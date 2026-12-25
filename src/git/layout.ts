import type { GraphLayout, PositionedEdge, PositionedNode, RepoState } from '../types/git';
import { getAncestors, getHeadCommitId } from './engine';

export const BRANCH_PALETTE = [
  '#1E6B47', // Forest Emerald — mainline
  '#1B5E8C', // Zora Sapphire
  '#C26A18', // Goron Amber
  '#B83A1E', // Fire Ember
  '#514182', // Twilight Indigo
  '#177E78', // Temple Teal
];

export function getBranchColor(name: string): string {
  if (name === 'main' || name === 'master') return '#1E6B47';
  if (name === 'feature' || name === 'feat' || name === 'ui') return '#1B5E8C';
  if (name === 'bugfix' || name === 'fix' || name === 'hotfix') return '#C26A18';
  if (name === 'release' || name === 'api') return '#514182';
  if (name === 'local' || name === 'dev') return '#177E78';
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 997;
  }
  return BRANCH_PALETTE[hash % BRANCH_PALETTE.length];
}

/**
 * Deterministic left-to-right railway DAG layout.
 * Assigns x by longest-path topological depth and y by railway lane (main always stays on lane 0).
 */
export function computeGraphLayout(
  state: RepoState,
  options?: { spacingX?: number; spacingY?: number; paddingX?: number; paddingY?: number }
): GraphLayout {
  const spacingX = options?.spacingX ?? 108;
  const spacingY = options?.spacingY ?? 76;
  const paddingX = options?.paddingX ?? 76;
  const paddingY = options?.paddingY ?? 76;

  const commitIds = Object.keys(state.commits);
  if (commitIds.length === 0) {
    return { nodes: [], edges: [], width: 400, height: 220, minX: 0, maxX: 400, minY: 0, maxY: 220 };
  }

  // Determine reachable commits from any branch, tag, or HEAD
  const reachable = new Set<string>();
  const headId = getHeadCommitId(state);
  getAncestors(state, headId).forEach((id) => reachable.add(id));
  Object.values(state.branches).forEach((bid) => {
    getAncestors(state, bid).forEach((id) => reachable.add(id));
  });
  Object.values(state.tags).forEach((tid) => {
    getAncestors(state, tid).forEach((id) => reachable.add(id));
  });

  // Compute topological depth (x column)
  const depthMap = new Map<string, number>();
  function getDepth(id: string): number {
    if (depthMap.has(id)) return depthMap.get(id)!;
    const c = state.commits[id];
    if (!c || c.parents.length === 0) {
      depthMap.set(id, 0);
      return 0;
    }
    const maxParent = Math.max(...c.parents.map((p) => getDepth(p)));
    const d = maxParent + 1;
    depthMap.set(id, d);
    return d;
  }
  commitIds.forEach((id) => getDepth(id));

  // Reverse children index
  const childrenMap = new Map<string, string[]>();
  for (const id of commitIds) {
    const c = state.commits[id];
    for (const p of c.parents) {
      const list = childrenMap.get(p) || [];
      list.push(id);
      childrenMap.set(p, list);
    }
  }

  // Determine primary mainline commits so `main` stays flat on lane 0
  const mainLineSet = new Set<string>();
  const mainTip = state.branches['main'] || state.branches['master'];
  if (mainTip) {
    let curr: string | undefined = mainTip;
    while (curr && state.commits[curr]) {
      mainLineSet.add(curr);
      curr = state.commits[curr].parents[0];
    }
  } else {
    // Follow first parents from oldest root
    let curr: string | undefined = headId;
    while (curr && state.commits[curr]) {
      mainLineSet.add(curr);
      curr = state.commits[curr].parents[0];
    }
  }

  // Assign lanes consistently by branch ancestry, with collision avoidance per depth column
  const laneMap = new Map<string, number>();
  const colorMap = new Map<string, string>();
  const occupiedAtDepth = new Map<number, Set<number>>();

  function markLane(id: string, lane: number, color: string) {
    const d = depthMap.get(id) ?? 0;
    let occ = occupiedAtDepth.get(d);
    if (!occ) {
      occ = new Set<number>();
      occupiedAtDepth.set(d, occ);
    }
    let chosen = lane;
    if (occ.has(chosen)) {
      // Find closest free lane (prefer alternating below +1, above -1, +2, -2...)
      let step = 1;
      while (occ.has(lane + step) && occ.has(lane - step)) {
        step++;
      }
      chosen = !occ.has(lane + step) ? lane + step : lane - step;
    }
    occ.add(chosen);
    laneMap.set(id, chosen);
    colorMap.set(id, color);
  }

  // 1. Place mainline strictly on lane 0
  const mainSorted = Array.from(mainLineSet).sort((a, b) => (depthMap.get(a) ?? 0) - (depthMap.get(b) ?? 0));
  for (const id of mainSorted) {
    markLane(id, 0, '#1E6B47');
  }

  // 2. Place remaining commits grouped by their branch tip or laneHint
  const nonMainBranches = Object.keys(state.branches)
    .filter((b) => b !== 'main' && b !== 'master')
    .sort();

  const branchOrderSlots = [1, -1, 2, -2, 3, -3, 4, -4];
  let slotIdx = 0;

  for (const bName of nonMainBranches) {
    const tip = state.branches[bName];
    const col = getBranchColor(bName);
    const preferredLane = branchOrderSlots[slotIdx % branchOrderSlots.length];
    slotIdx++;

    const chain: string[] = [];
    let curr: string | undefined = tip;
    while (curr && state.commits[curr] && !laneMap.has(curr)) {
      chain.push(curr);
      curr = state.commits[curr].parents[0];
    }
    chain.reverse();
    for (const id of chain) {
      markLane(id, preferredLane, col);
    }
  }

  // 3. Place any remaining (detached/orphaned/tag-only) commits
  const remaining = commitIds
    .filter((id) => !laneMap.has(id))
    .sort((a, b) => (depthMap.get(a) ?? 0) - (depthMap.get(b) ?? 0));

  for (const id of remaining) {
    const c = state.commits[id];
    const hintColor = c.laneHint && c.laneHint !== 'detached' ? getBranchColor(c.laneHint) : '#64748B';
    const parentLane = c.parents[0] ? laneMap.get(c.parents[0]) ?? 1 : 0;
    const preferredLane = reachable.has(id) ? parentLane : Math.max(1, parentLane + 1);
    markLane(id, preferredLane, reachable.has(id) ? hintColor : '#94A3B8');
  }

  // Normalize lanes to pixel coordinates
  const lanes = Array.from(laneMap.values());
  const minLane = Math.min(0, ...lanes);
  const maxLane = Math.max(0, ...lanes);
  const maxDepth = Math.max(0, ...Array.from(depthMap.values()));

  // Build ref lookups
  const branchesAt = new Map<string, string[]>();
  for (const [bName, bid] of Object.entries(state.branches).sort(([a], [b]) => a.localeCompare(b))) {
    const arr = branchesAt.get(bid) || [];
    arr.push(bName);
    branchesAt.set(bid, arr);
  }
  const tagsAt = new Map<string, string[]>();
  for (const [tName, tid] of Object.entries(state.tags).sort(([a], [b]) => a.localeCompare(b))) {
    const arr = tagsAt.get(tid) || [];
    arr.push(tName);
    tagsAt.set(tid, arr);
  }

  const nodeMap = new Map<string, PositionedNode>();
  const nodes: PositionedNode[] = [];

  for (const id of commitIds) {
    const c = state.commits[id];
    const depth = depthMap.get(id) ?? 0;
    const lane = laneMap.get(id) ?? 0;
    const x = paddingX + depth * spacingX;
    // Flip so negative lanes sit above lane 0 and positive lanes sit below lane 0
    const y = paddingY + (lane - minLane) * spacingY;
    const node: PositionedNode = {
      id,
      commit: c,
      x,
      y,
      depth,
      lane,
      color: colorMap.get(id) || '#1D4ED8',
      isReachable: reachable.has(id),
      isHead: id === headId,
      branches: branchesAt.get(id) || [],
      tags: tagsAt.get(id) || [],
    };
    nodeMap.set(id, node);
    nodes.push(node);
  }

  // Build edges
  const edges: PositionedEdge[] = [];
  for (const node of nodes) {
    node.commit.parents.forEach((pid, pIdx) => {
      const parentNode = nodeMap.get(pid);
      if (!parentNode) return;
      const isMergeEdge = pIdx > 0;
      edges.push({
        id: `${node.id}->${pid}:${pIdx}`,
        from: node,
        to: parentNode,
        parentIndex: pIdx,
        color: isMergeEdge ? parentNode.color : node.color,
        isMergeEdge,
        isReachable: node.isReachable && parentNode.isReachable,
      });
    });
  }

  const width = paddingX * 2 + maxDepth * spacingX;
  const height = paddingY * 2 + (maxLane - minLane) * spacingY;

  return {
    nodes,
    edges,
    width: Math.max(width, 280),
    height: Math.max(height, 180),
    minX: 0,
    maxX: width,
    minY: 0,
    maxY: height,
  };
}

/** Smooth cubic Bézier railway path between a parent commit (left) and child commit (right). */
export function buildEdgePath(edge: PositionedEdge): string {
  const x1 = edge.to.x; // parent
  const y1 = edge.to.y;
  const x2 = edge.from.x; // child
  const y2 = edge.from.y;

  if (Math.abs(y1 - y2) < 1) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  const dx = Math.max(36, (x2 - x1) * 0.55);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

import type { MatchRules, ObjectiveStatus, RepoState } from '../types/git';
import { getHeadCommitId } from './engine';

/**
 * Generates a canonical structural fingerprint for the DAG rooted at `commitId`.
 * Merge parents are order-preserved (or normalized when exact shape matches).
 */
function subgraphSignature(
  state: RepoState,
  commitId: string,
  matchOrigin: boolean,
  memo: Map<string, string>
): string {
  const cached = memo.get(commitId);
  if (cached) return cached;

  const commit = state.commits[commitId];
  if (!commit) return 'MISSING';

  const parentSigs = commit.parents.map((p) => subgraphSignature(state, p, matchOrigin, memo));
  // For merge commits, parent order represents mainline vs merged-in branch;
  // allow structural match regardless of merge commit origin ID (since new merge commit gets fresh ID).
  const nodeTag = matchOrigin
    ? commit.kind === 'merge'
      ? `M`
      : commit.originId.startsWith('revert:')
      ? commit.originId
      : commit.originId
    : commit.kind === 'merge'
    ? 'M'
    : 'N';

  const sig = `${nodeTag}(${parentSigs.join(',')})`;
  memo.set(commitId, sig);
  return sig;
}

/**
 * Compares two subgraphs structurally.
 * When `matchOrigin` is false, any newly created linear commits count equally as long as topology matches.
 * When `matchOrigin` is true, copied/rebased/cherry-picked commits must share matching `originId`
 * (fresh user commits made in the puzzle also match fresh commits in target by position!).
 */
function matchSubgraph(
  current: RepoState,
  currId: string,
  target: RepoState,
  targId: string,
  matchOrigin: boolean,
  seen: Set<string> = new Set()
): boolean {
  const pairKey = `${currId}::${targId}`;
  if (seen.has(pairKey)) return true;

  const c = current.commits[currId];
  const t = target.commits[targId];
  if (!c || !t) return false;
  if (c.parents.length !== t.parents.length) return false;

  if (matchOrigin) {
    // Targets marked with wildcard origin '*' accept any fresh non-revert commit
    if (t.originId === '*') {
      if (c.originId.startsWith('revert:')) return false;
    } else if (t.kind === 'merge') {
      // Merges match by parent topology
    } else if (c.originId !== t.originId) {
      return false;
    }
  }

  seen.add(pairKey);

  if (c.parents.length === 0) return true;
  if (c.parents.length === 1) {
    return matchSubgraph(current, c.parents[0], target, t.parents[0], matchOrigin, seen);
  }

  // For merge commits, try exact order first, then swapped parent order if topology permits
  const direct =
    matchSubgraph(current, c.parents[0], target, t.parents[0], matchOrigin, new Set(seen)) &&
    matchSubgraph(current, c.parents[1], target, t.parents[1], matchOrigin, new Set(seen));
  if (direct) return true;

  return (
    matchSubgraph(current, c.parents[0], target, t.parents[1], matchOrigin, new Set(seen)) &&
    matchSubgraph(current, c.parents[1], target, t.parents[0], matchOrigin, new Set(seen))
  );
}

export function evaluateGoal(
  current: RepoState,
  target: RepoState,
  rules: MatchRules
): { solved: boolean; objectives: ObjectiveStatus[] } {
  const objectives: ObjectiveStatus[] = [];
  const matchOrigin = Boolean(rules.matchOrigin);

  // Check each required branch
  for (const branchName of rules.requireBranches) {
    const tId = target.branches[branchName];
    const cId = current.branches[branchName];
    const met = Boolean(tId && cId && matchSubgraph(current, cId, target, tId, matchOrigin));
    objectives.push({
      id: `branch:${branchName}`,
      label: `Branch '${branchName}' matches target history`,
      met,
    });
  }

  // Check no extra branches if exactBranches is set
  if (rules.exactBranches) {
    const allowed = new Set(Object.keys(target.branches));
    const extras = Object.keys(current.branches).filter((b) => !allowed.has(b));
    objectives.push({
      id: 'exact-branches',
      label: extras.length === 0 ? 'No extra branches left behind' : `Remove extra branch: ${extras.join(', ')}`,
      met: extras.length === 0,
    });
  }

  // Check required tags
  for (const tagName of rules.requireTags || []) {
    const tId = target.tags[tagName];
    const cId = current.tags[tagName];
    const met = Boolean(tId && cId && matchSubgraph(current, cId, target, tId, matchOrigin));
    objectives.push({
      id: `tag:${tagName}`,
      label: `Tag '${tagName}' points to target commit`,
      met,
    });
  }

  // Check HEAD alignment
  if (rules.matchHead) {
    let headMet = false;
    let label = '';
    if (target.head.type === 'branch') {
      headMet = current.head.type === 'branch' && current.head.ref === target.head.ref;
      label = `HEAD is attached to '${target.head.ref}'`;
    } else {
      const cHeadId = getHeadCommitId(current);
      headMet =
        current.head.type === 'detached' &&
        matchSubgraph(current, cHeadId, target, target.head.ref, matchOrigin);
      const tLabel = target.commits[target.head.ref]?.label || target.head.ref;
      label = `HEAD is detached at commit '${tLabel}'`;
    }
    objectives.push({
      id: 'head',
      label,
      met: headMet,
    });
  }

  return {
    solved: objectives.every((o) => o.met),
    objectives,
  };
}

export function getStructuralSignature(state: RepoState, commitId: string): string {
  return subgraphSignature(state, commitId, false, new Map());
}

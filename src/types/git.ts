export interface GitCommit {
  id: string;
  label: string;
  parents: string[];
  message: string;
  /** Identifies original commit lineage for cherry-pick / rebase / revert validation */
  originId: string;
  kind?: 'normal' | 'merge' | 'revert' | 'copied';
  /** Branch lane hint used to color commits consistently along the graph */
  laneHint?: string;
}

export interface HeadRef {
  type: 'branch' | 'detached';
  ref: string; // branch name if attached, commit id if detached
}

export interface RepoState {
  commits: Record<string, GitCommit>;
  branches: Record<string, string>; // branchName -> commitId
  tags: Record<string, string>; // tagName -> commitId
  head: HeadRef;
  nextSeq: number;
}

export type CommandKind =
  | 'commit'
  | 'branch'
  | 'checkout'
  | 'merge'
  | 'rebase'
  | 'cherry-pick'
  | 'reset'
  | 'revert'
  | 'tag'
  | 'info'
  | 'error'
  | 'system';

export interface CommandResult {
  ok: boolean;
  state: RepoState;
  output: string;
  kind: CommandKind;
  countsAsMove: boolean;
  newCommitIds?: string[];
  clearTerminal?: boolean;
  action?: 'undo' | 'redo' | 'reset-level';
}

export interface TerminalEntry {
  id: string;
  input: string;
  output: string;
  ok: boolean;
  kind: CommandKind;
}

export interface ObjectiveStatus {
  id: string;
  label: string;
  met: boolean;
}

export interface MatchRules {
  /** Match exact branch positions & DAG shape */
  requireBranches: string[];
  /** Match tags if present */
  requireTags?: string[];
  /** Whether HEAD must match target.head */
  matchHead: boolean;
  /** Require copied/rebased/cherry-picked commits to carry matching originId */
  matchOrigin?: boolean;
  /** If true, reject extra branches not listed in target.branches */
  exactBranches?: boolean;
}

export interface PuzzleLevel {
  id: string;
  number: number;
  chapter: string;
  chapterNumber: number;
  title: string;
  summary: string;
  goalText: string;
  par: number;
  xp: number;
  unlockedCommands: string[];
  quickCommands: string[];
  hints: [string, string, string];
  takeaway: string;
  initialState: RepoState;
  targetState: RepoState;
  rules: MatchRules;
}

export interface LevelProgress {
  solved: boolean;
  bestMoves: number;
  stars: number; // 1..3
  hintsUsed: number;
}

export interface PlayerProgress {
  playerId: string;
  playerName: string;
  levels: Record<string, LevelProgress>;
  xp: number;
  streak: number;
  lastSolvedDate: string | null;
  muted: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  xp: number;
  solvedCount: number;
  totalStars: number;
  streak: number;
  updatedAt: string;
}

export interface PositionedNode {
  id: string;
  commit: GitCommit;
  x: number;
  y: number;
  depth: number;
  lane: number;
  color: string;
  isReachable: boolean;
  isHead: boolean;
  branches: string[];
  tags: string[];
}

export interface PositionedEdge {
  id: string;
  from: PositionedNode; // child commit
  to: PositionedNode; // parent commit
  parentIndex: number;
  color: string;
  isMergeEdge: boolean;
  isReachable: boolean;
}

export interface GraphLayout {
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  width: number;
  height: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

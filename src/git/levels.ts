import type { GitCommit, PuzzleLevel, RepoState } from '../types/git';

function c(
  id: string,
  parents: string[],
  message: string,
  opts?: { label?: string; originId?: string; kind?: GitCommit['kind']; laneHint?: string }
): GitCommit {
  return {
    id,
    label: opts?.label ?? id,
    parents,
    message,
    originId: opts?.originId ?? id,
    kind: opts?.kind ?? (parents.length > 1 ? 'merge' : 'normal'),
    laneHint: opts?.laneHint ?? 'main',
  };
}

function repo(
  commitsList: GitCommit[],
  branches: Record<string, string>,
  head: RepoState['head'],
  nextSeq: number,
  tags: Record<string, string> = {}
): RepoState {
  const commits: Record<string, GitCommit> = {};
  for (const item of commitsList) commits[item.id] = item;
  return { commits, branches, tags, head, nextSeq };
}

export const LEVELS: PuzzleLevel[] = [
  // ─── CHAPTER 1: FOREST TEMPLE ────────────────────────────────────
  {
    id: 'first-commit',
    number: 1,
    chapter: 'Forest Temple',
    chapterNumber: 1,
    title: 'Kokiri Stepping Stones',
    summary: 'Carve two new rune commits along the main forest path.',
    goalText: 'Link must make two commits on `main` to advance the path from `c1` to `c3` and unseal the temple gate.',
    par: 2,
    xp: 100,
    unlockedCommands: ['git commit'],
    quickCommands: ['git commit'],
    hints: [
      'A commit saves a new stone snapshot attached to whatever branch HEAD points to.',
      'You are already on `main`. Run `git commit` twice.',
      'Type `git commit`, press Enter, then run `git commit` again.',
    ],
    takeaway: 'Every commit links a new snapshot to its parent and guides the active branch pointer forward along the temple path.',
    initialState: repo(
      [c('c0', [], 'Initial commit'), c('c1', ['c0'], 'Add project readme')],
      { main: 'c1' },
      { type: 'branch', ref: 'main' },
      2
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Add project readme'),
        c('c2', ['c1'], 'Commit c2', { originId: '*' }),
        c('c3', ['c2'], 'Commit c3', { originId: '*' }),
      ],
      { main: 'c3' },
      { type: 'branch', ref: 'main' },
      4
    ),
    rules: {
      requireBranches: ['main'],
      matchHead: true,
      exactBranches: true,
    },
  },
  {
    id: 'safe-branch',
    number: 2,
    chapter: 'Forest Temple',
    chapterNumber: 1,
    title: 'The Hidden Grove',
    summary: 'Carve a side branch so the sacred main trail stays undisturbed.',
    goalText: 'Open a branch named `feature`, guide Link (HEAD) onto it, and record one commit. Leave `main` resting at `c1`.',
    par: 2,
    xp: 120,
    unlockedCommands: ['git branch', 'git checkout', 'git commit'],
    quickCommands: ['git checkout -b feature', 'git commit'],
    hints: [
      'Use `git branch feature` followed by `git checkout feature`, or combine both into one command.',
      'The shortcut `git checkout -b feature` creates and checks out `feature` in a single move.',
      'Run `git checkout -b feature`, then run `git commit`.',
    ],
    takeaway: 'Branches are lightweight pointers to commits. Creating one lets you experiment freely while keeping `main` untouched.',
    initialState: repo(
      [c('c0', [], 'Initial commit'), c('c1', ['c0'], 'Set up router')],
      { main: 'c1' },
      { type: 'branch', ref: 'main' },
      2
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Set up router'),
        c('c2', ['c1'], 'Work on feature', { originId: '*', laneHint: 'feature' }),
      ],
      { main: 'c1', feature: 'c2' },
      { type: 'branch', ref: 'feature' },
      3
    ),
    rules: {
      requireBranches: ['main', 'feature'],
      matchHead: true,
      exactBranches: true,
    },
  },
  {
    id: 'merging-back',
    number: 3,
    chapter: 'Forest Temple',
    chapterNumber: 1,
    title: 'Chamber of Courage',
    summary: 'Unite two diverging forest trails to awaken the first relic.',
    goalText: 'Branch `bugfix` with one commit, return to `main` for one commit, then merge `bugfix` into `main` to claim the Triforce of Courage.',
    par: 5,
    xp: 160,
    unlockedCommands: ['git checkout -b', 'git checkout', 'git commit', 'git merge'],
    quickCommands: ['git checkout -b bugfix', 'git commit', 'git checkout main', 'git merge bugfix'],
    hints: [
      'A true merge commit happens when both branches have moved forward since they split.',
      'Sequence: branch `bugfix` → commit → checkout `main` → commit → merge `bugfix`.',
      'Run: `git checkout -b bugfix`, `git commit`, `git checkout main`, `git commit`, `git merge bugfix`.',
    ],
    takeaway: 'When two branches diverge, `git merge` creates a special commit with two parents that ties both histories back together.',
    initialState: repo(
      [c('c0', [], 'Initial commit'), c('c1', ['c0'], 'Add auth shell')],
      { main: 'c1' },
      { type: 'branch', ref: 'main' },
      2
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Add auth shell'),
        c('c2', ['c1'], 'Fix token expiry', { originId: '*', laneHint: 'bugfix' }),
        c('c3', ['c1'], 'Update header copy', { originId: '*', laneHint: 'main' }),
        c('c4', ['c3', 'c2'], 'Merge bugfix into main', { kind: 'merge', originId: '*', laneHint: 'main' }),
      ],
      { main: 'c4', bugfix: 'c2' },
      { type: 'branch', ref: 'main' },
      5
    ),
    rules: {
      requireBranches: ['main', 'bugfix'],
      matchHead: true,
      exactBranches: true,
    },
  },

  // ─── CHAPTER 2: FIRE TEMPLE ──────────────────────────────────────
  {
    id: 'straight-line-rebase',
    number: 4,
    chapter: 'Fire Temple',
    chapterNumber: 2,
    title: 'Bridge of Embers',
    summary: 'Reforge a side trail directly onto the molten main bridge.',
    goalText: 'Rebase `feature` onto `main` so Link’s bridge runs straight ahead of `c2` without a split.',
    par: 2,
    xp: 180,
    unlockedCommands: ['git checkout', 'git rebase'],
    quickCommands: ['git checkout feature', 'git rebase main'],
    hints: [
      '`git rebase` copies commits from the current branch onto the tip of another branch.',
      'Switch to `feature` first, then run `git rebase main`. (Or try `git rebase main feature` in 1 move!)',
      'Run `git checkout feature` followed by `git rebase main`.',
    ],
    takeaway: 'Rebasing rewrites branch commits onto a new base, trading a merge diamond for a crisp, linear commit history.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Add layout'),
        c('c2', ['c1'], 'Polish navbar', { laneHint: 'main' }),
        c('c3', ['c1'], 'Build search bar', { laneHint: 'feature' }),
      ],
      { main: 'c2', feature: 'c3' },
      { type: 'branch', ref: 'main' },
      4
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Add layout'),
        c('c2', ['c1'], 'Polish navbar', { laneHint: 'main' }),
        c('c3p', ['c2'], 'Build search bar', { label: "c3'", originId: 'c3', kind: 'copied', laneHint: 'feature' }),
      ],
      { main: 'c2', feature: 'c3p' },
      { type: 'branch', ref: 'feature' },
      4
    ),
    rules: {
      requireBranches: ['main', 'feature'],
      matchHead: true,
      matchOrigin: true,
    },
  },
  {
    id: 'fast-forward-finish',
    number: 5,
    chapter: 'Fire Temple',
    chapterNumber: 2,
    title: 'Goron Hammer Surge',
    summary: 'Rebase the fire tunnel and slide main straight to the tip.',
    goalText: 'Rebase `bugfix` onto `main`, then switch to `main` and fast-forward merge `bugfix` so both stand at the volcanic crest.',
    par: 3,
    xp: 200,
    unlockedCommands: ['git rebase', 'git checkout', 'git merge'],
    quickCommands: ['git rebase main bugfix', 'git checkout main', 'git merge bugfix'],
    hints: [
      'Currently `bugfix` is already checked out. Start by rebasing it onto `main`.',
      'Once `bugfix` descends directly from `main`, merging `bugfix` into `main` triggers a fast-forward.',
      'Run: `git rebase main`, `git checkout main`, `git merge bugfix`.',
    ],
    takeaway: 'When one branch is strictly ahead of another, `git merge` simply slides the pointer forward with zero extra merge commits.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Core engine'),
        c('c2', ['c1'], 'Docs tweak', { laneHint: 'main' }),
        c('c3', ['c1'], 'Fix cache bug', { laneHint: 'bugfix' }),
        c('c4', ['c3'], 'Add cache test', { laneHint: 'bugfix' }),
      ],
      { main: 'c2', bugfix: 'c4' },
      { type: 'branch', ref: 'bugfix' },
      5
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Core engine'),
        c('c2', ['c1'], 'Docs tweak', { laneHint: 'main' }),
        c('c3p', ['c2'], 'Fix cache bug', { label: "c3'", originId: 'c3', kind: 'copied', laneHint: 'main' }),
        c('c4p', ['c3p'], 'Add cache test', { label: "c4'", originId: 'c4', kind: 'copied', laneHint: 'main' }),
      ],
      { main: 'c4p', bugfix: 'c4p' },
      { type: 'branch', ref: 'main' },
      5
    ),
    rules: {
      requireBranches: ['main', 'bugfix'],
      matchHead: true,
      matchOrigin: true,
    },
  },
  {
    id: 'detaching-head',
    number: 6,
    chapter: 'Fire Temple',
    chapterNumber: 2,
    title: 'Volvagia’s Trial',
    summary: 'Step backward along the stone timeline without shifting any branch.',
    goalText: 'Detach `HEAD` onto commit `c1` using a relative ref (`HEAD~2` or `main~2`), leaving `main` unchanged, to claim the Triforce of Power.',
    par: 1,
    xp: 180,
    unlockedCommands: ['git checkout'],
    quickCommands: ['git checkout HEAD~2'],
    hints: [
      '`~n` walks `n` first-parent commits backward from a reference.',
      'From `c3`, stepping back 2 commits lands directly on `c1`.',
      'Run `git checkout HEAD~2` (or `git checkout c1`).',
    ],
    takeaway: 'Checking out a commit directly detaches `HEAD` — letting you inspect old snapshots safely without altering any branch pointer.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Stable checkpoint'),
        c('c2', ['c1'], 'Refactor store'),
        c('c3', ['c2'], 'Experiment layout'),
      ],
      { main: 'c3' },
      { type: 'branch', ref: 'main' },
      4
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Stable checkpoint'),
        c('c2', ['c1'], 'Refactor store'),
        c('c3', ['c2'], 'Experiment layout'),
      ],
      { main: 'c3' },
      { type: 'detached', ref: 'c1' },
      4
    ),
    rules: {
      requireBranches: ['main'],
      matchHead: true,
      matchOrigin: true,
    },
  },

  // ─── CHAPTER 3: WATER TEMPLE ─────────────────────────────────────
  {
    id: 'reversing-safely',
    number: 7,
    chapter: 'Water Temple',
    chapterNumber: 3,
    title: 'Rising & Falling Tides',
    summary: 'Rewind a private current while safely reverting the shared channel.',
    goalText: 'Rewind `local` back by 1 commit with `git reset`. Then switch to `main` and undo `c2` safely with `git revert c2`.',
    par: 3,
    xp: 220,
    unlockedCommands: ['git reset', 'git checkout', 'git revert'],
    quickCommands: ['git reset HEAD~1', 'git checkout main', 'git revert c2'],
    hints: [
      'You start on `local` (at `c3`). `git reset HEAD~1` rewinds it cleanly to `c2`.',
      'On shared branches like `main`, `git revert` keeps history intact by appending an inverse commit.',
      'Run: `git reset HEAD~1`, `git checkout main`, `git revert c2`.',
    ],
    takeaway: 'Use `git reset` to rewrite private local work, and `git revert` to safely undo commits that others already share.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Release base'),
        c('c2', ['c1'], 'Broken migration', { laneHint: 'main' }),
        c('c3', ['c2'], 'Unpushed draft', { laneHint: 'local' }),
      ],
      { main: 'c2', local: 'c3' },
      { type: 'branch', ref: 'local' },
      4
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Release base'),
        c('c2', ['c1'], 'Broken migration', { laneHint: 'main' }),
        c('c4', ['c2'], 'Revert "c2"', { originId: 'revert:c2', kind: 'revert', laneHint: 'main' }),
      ],
      { main: 'c4', local: 'c2' },
      { type: 'branch', ref: 'main' },
      5
    ),
    rules: {
      requireBranches: ['main', 'local'],
      matchHead: true,
      matchOrigin: true,
    },
  },
  {
    id: 'cherry-picking',
    number: 8,
    chapter: 'Water Temple',
    chapterNumber: 3,
    title: 'Zora Pearls',
    summary: 'Gather exact pearls from side streams without merging the whole current.',
    goalText: 'Cherry-pick `c3` (from `bugfix`) and `c5` (from `side`) directly onto `main` in that exact order.',
    par: 1,
    xp: 220,
    unlockedCommands: ['git cherry-pick'],
    quickCommands: ['git cherry-pick c3 c5'],
    hints: [
      '`git cherry-pick` accepts one or more commit IDs and copies them onto HEAD in order.',
      'You are already on `main`. Do not merge `bugfix` or `side` — leave `c2` and `c4` behind.',
      'Run `git cherry-pick c3 c5` (or run them one at a time in 2 moves).',
    ],
    takeaway: 'Cherry-picking is ideal for backporting a single urgent fix without pulling in unfinished work from another branch.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'App baseline'),
        c('c2', ['c1'], 'WIP logging', { laneHint: 'bugfix' }),
        c('c3', ['c2'], 'Fix crash on save', { laneHint: 'bugfix' }),
        c('c4', ['c1'], 'Draft theme', { laneHint: 'side' }),
        c('c5', ['c4'], 'Fix keyboard focus', { laneHint: 'side' }),
      ],
      { main: 'c1', bugfix: 'c3', side: 'c5' },
      { type: 'branch', ref: 'main' },
      6
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'App baseline'),
        c('c2', ['c1'], 'WIP logging', { laneHint: 'bugfix' }),
        c('c3', ['c2'], 'Fix crash on save', { laneHint: 'bugfix' }),
        c('c4', ['c1'], 'Draft theme', { laneHint: 'side' }),
        c('c5', ['c4'], 'Fix keyboard focus', { laneHint: 'side' }),
        c('c3p', ['c1'], 'Fix crash on save', { label: "c3'", originId: 'c3', kind: 'copied', laneHint: 'main' }),
        c('c5p', ['c3p'], 'Fix keyboard focus', { label: "c5'", originId: 'c5', kind: 'copied', laneHint: 'main' }),
      ],
      { main: 'c5p', bugfix: 'c3', side: 'c5' },
      { type: 'branch', ref: 'main' },
      6
    ),
    rules: {
      requireBranches: ['main', 'bugfix', 'side'],
      matchHead: true,
      matchOrigin: true,
    },
  },
  {
    id: 'relocating-branches',
    number: 9,
    chapter: 'Water Temple',
    chapterNumber: 3,
    title: 'Shifting Watergates',
    summary: 'Move branch gates precisely using force flags.',
    goalText: 'Move `main` to `c4`, move `bugfix` back to `c0`, and detach `HEAD` onto `c1` to earn the Triforce of Wisdom.',
    par: 3,
    xp: 240,
    unlockedCommands: ['git branch -f', 'git checkout'],
    quickCommands: ['git branch -f main c4', 'git branch -f bugfix c0', 'git checkout c1'],
    hints: [
      '`git branch -f <name> <target>` teleports any branch pointer to a specific commit.',
      'You can point at commits by ID (`c4`, `c0`, `c1`) or by relative ref (`main~1`, `bugfix~3`).',
      'Run: `git branch -f main c4`, `git branch -f bugfix c0`, `git checkout c1`.',
    ],
    takeaway: 'In Git, branches are just movable labels. `git branch -f` lets you re-point any label cleanly without touching your working commit.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Shared base'),
        c('c2', ['c1'], 'Main work', { laneHint: 'main' }),
        c('c3', ['c1'], 'Fix part 1', { laneHint: 'bugfix' }),
        c('c4', ['c3'], 'Fix part 2', { laneHint: 'bugfix' }),
      ],
      { main: 'c2', bugfix: 'c4' },
      { type: 'branch', ref: 'main' },
      5
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Shared base'),
        c('c2', ['c1'], 'Main work', { laneHint: 'main' }),
        c('c3', ['c1'], 'Fix part 1', { laneHint: 'bugfix' }),
        c('c4', ['c3'], 'Fix part 2', { laneHint: 'bugfix' }),
      ],
      { main: 'c4', bugfix: 'c0' },
      { type: 'detached', ref: 'c1' },
      5
    ),
    rules: {
      requireBranches: ['main', 'bugfix'],
      matchHead: true,
      matchOrigin: true,
    },
  },

  // ─── CHAPTER 4: TEMPLE OF TIME ───────────────────────────────────
  {
    id: 'tagging-release',
    number: 10,
    chapter: 'Temple of Time',
    chapterNumber: 4,
    title: 'Pedestal of Seals',
    summary: 'Align the sacred timeline and carve a permanent version seal.',
    goalText: 'Rebase `release` onto `main`, fast-forward `main` to `release`, and seal the tip commit with tag `v1.0`.',
    par: 4,
    xp: 260,
    unlockedCommands: ['git rebase', 'git checkout', 'git merge', 'git tag'],
    quickCommands: ['git rebase main release', 'git checkout main', 'git merge release', 'git tag v1.0'],
    hints: [
      'First straighten `release` on top of `main` using `git rebase main release`.',
      'Then switch to `main`, merge `release` (fast-forward), and run `git tag v1.0`.',
      'Run: `git rebase main release`, `git checkout main`, `git merge release`, `git tag v1.0`.',
    ],
    takeaway: 'Unlike branches, tags never move when you make new commits — they act as permanent milestones for releases.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Core API'),
        c('c2', ['c1'], 'Update changelog', { laneHint: 'main' }),
        c('c3', ['c1'], 'Finalize bundle', { laneHint: 'release' }),
      ],
      { main: 'c2', release: 'c3' },
      { type: 'branch', ref: 'main' },
      4
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Core API'),
        c('c2', ['c1'], 'Update changelog', { laneHint: 'main' }),
        c('c3p', ['c2'], 'Finalize bundle', { label: "c3'", originId: 'c3', kind: 'copied', laneHint: 'main' }),
      ],
      { main: 'c3p', release: 'c3p' },
      { type: 'branch', ref: 'main' },
      4,
      { 'v1.0': 'c3p' }
    ),
    rules: {
      requireBranches: ['main', 'release'],
      requireTags: ['v1.0'],
      matchHead: true,
      matchOrigin: true,
    },
  },
  {
    id: 'multi-parent-dance',
    number: 11,
    chapter: 'Temple of Time',
    chapterNumber: 4,
    title: 'Song of Two Timelines',
    summary: 'Merge the present branch and rebase the hotfix across it.',
    goalText: 'Merge `feature` into `main`, then rebase `hotfix` onto the updated `main` merge commit so `hotfix` holds both timelines.',
    par: 2,
    xp: 280,
    unlockedCommands: ['git merge', 'git rebase'],
    quickCommands: ['git merge feature', 'git rebase main hotfix'],
    hints: [
      'You are currently on `main`. Start by merging `feature` into `main`.',
      'Next, move `hotfix` cleanly onto the new tip of `main` with `git rebase main hotfix`.',
      'Run: `git merge feature`, then `git rebase main hotfix`.',
    ],
    takeaway: 'Merging combines completed features into `main`, and rebasing keeps in-flight hotfixes anchored cleanly to the latest tip.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Base app'),
        c('c2', ['c1'], 'Main tweak', { laneHint: 'main' }),
        c('c3', ['c1'], 'Feature panel', { laneHint: 'feature' }),
        c('c4', ['c1'], 'Urgent patch', { laneHint: 'hotfix' }),
      ],
      { main: 'c2', feature: 'c3', hotfix: 'c4' },
      { type: 'branch', ref: 'main' },
      5
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'Base app'),
        c('c2', ['c1'], 'Main tweak', { laneHint: 'main' }),
        c('c3', ['c1'], 'Feature panel', { laneHint: 'feature' }),
        c('c5', ['c2', 'c3'], 'Merge feature into main', { kind: 'merge', originId: '*', laneHint: 'main' }),
        c('c4p', ['c5'], 'Urgent patch', { label: "c4'", originId: 'c4', kind: 'copied', laneHint: 'hotfix' }),
      ],
      { main: 'c5', feature: 'c3', hotfix: 'c4p' },
      { type: 'branch', ref: 'hotfix' },
      6
    ),
    rules: {
      requireBranches: ['main', 'feature', 'hotfix'],
      matchHead: true,
      matchOrigin: true,
    },
  },
  {
    id: 'stacked-branch-fix',
    number: 12,
    chapter: 'Temple of Time',
    chapterNumber: 4,
    title: 'The Sacred Triforce',
    summary: 'Final trial: unite cherry-pick, rebase, merge, and tag to claim the Triforce.',
    goalText: 'On `main`, cherry-pick hotfix `c4` (skip `c3`). Then rebase `ui` onto `main`, fast-forward `main` to `ui`, and seal it with tag `v2.0`.',
    par: 5,
    xp: 350,
    unlockedCommands: ['git cherry-pick', 'git rebase', 'git checkout', 'git merge', 'git tag'],
    quickCommands: ['git cherry-pick c4', 'git rebase main ui', 'git checkout main', 'git merge ui', 'git tag v2.0'],
    hints: [
      'Start on `main` and grab only `c4` using `git cherry-pick c4`.',
      'Rebase `ui` onto the new `main` tip — notice `api` stays cleanly untouched on `c2`.',
      'Run: `git cherry-pick c4`, `git rebase main ui`, `git checkout main`, `git merge ui`, `git tag v2.0`.',
    ],
    takeaway: 'Mastering Git means composing small, predictable operations — cherry-pick, rebase, merge, and tag — to keep any release graph effortless to read.',
    initialState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'v1.0 base'),
        c('c2', ['c1'], 'API schema', { laneHint: 'api' }),
        c('c3', ['c1'], 'Experimental cache', { laneHint: 'hotfix' }),
        c('c4', ['c3'], 'Critical auth patch', { laneHint: 'hotfix' }),
        c('c5', ['c1'], 'Redesign cards', { laneHint: 'ui' }),
      ],
      { main: 'c1', api: 'c2', hotfix: 'c4', ui: 'c5' },
      { type: 'branch', ref: 'main' },
      6
    ),
    targetState: repo(
      [
        c('c0', [], 'Initial commit'),
        c('c1', ['c0'], 'v1.0 base'),
        c('c2', ['c1'], 'API schema', { laneHint: 'api' }),
        c('c3', ['c1'], 'Experimental cache', { laneHint: 'hotfix' }),
        c('c4', ['c3'], 'Critical auth patch', { laneHint: 'hotfix' }),
        c('c4p', ['c1'], 'Critical auth patch', { label: "c4'", originId: 'c4', kind: 'copied', laneHint: 'main' }),
        c('c5p', ['c4p'], 'Redesign cards', { label: "c5'", originId: 'c5', kind: 'copied', laneHint: 'main' }),
      ],
      { main: 'c5p', api: 'c2', hotfix: 'c4', ui: 'c5p' },
      { type: 'branch', ref: 'main' },
      6,
      { 'v2.0': 'c5p' }
    ),
    rules: {
      requireBranches: ['main', 'api', 'hotfix', 'ui'],
      requireTags: ['v2.0'],
      matchHead: true,
      matchOrigin: true,
    },
  },
];

export const SANDBOX_INITIAL_STATE: RepoState = repo(
  [
    c('c0', [], 'Initial commit'),
    c('c1', ['c0'], 'Set up workspace'),
    c('c2', ['c1'], 'Add core modules', { laneHint: 'main' }),
    c('c3', ['c1'], 'Prototype new nav', { laneHint: 'feature' }),
  ],
  { main: 'c2', feature: 'c3' },
  { type: 'branch', ref: 'main' },
  4,
  { 'v0.1': 'c1' }
);

export interface CheatSheetEntry {
  command: string;
  title: string;
  description: string;
  example: string;
  before: RepoState;
  after: RepoState;
}

export const CHEAT_SHEET_ENTRIES: CheatSheetEntry[] = [
  {
    command: 'git commit',
    title: 'Record a snapshot',
    description: 'Creates a new commit linked to HEAD and moves the active branch forward.',
    example: 'git commit -m "Add login"',
    before: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Base')], { main: 'c1' }, { type: 'branch', ref: 'main' }, 2),
    after: repo(
      [c('c0', [], 'Init'), c('c1', ['c0'], 'Base'), c('c2', ['c1'], 'Add login')],
      { main: 'c2' },
      { type: 'branch', ref: 'main' },
      3
    ),
  },
  {
    command: 'git checkout -b <name>',
    title: 'Branch & switch',
    description: 'Creates a lightweight pointer at HEAD and immediately switches onto it.',
    example: 'git checkout -b feature',
    before: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Base')], { main: 'c1' }, { type: 'branch', ref: 'main' }, 2),
    after: repo(
      [c('c0', [], 'Init'), c('c1', ['c0'], 'Base'), c('c2', ['c1'], 'New', { laneHint: 'feature' })],
      { main: 'c1', feature: 'c2' },
      { type: 'branch', ref: 'feature' },
      3
    ),
  },
  {
    command: 'git merge <branch>',
    title: 'Join two timelines',
    description: 'Creates a two-parent merge commit when branches diverge, or fast-forwards when linear.',
    example: 'git merge feature',
    before: repo(
      [c('c0', [], 'Init'), c('c1', ['c0'], 'Main'), c('c2', ['c0'], 'Feat', { laneHint: 'feature' })],
      { main: 'c1', feature: 'c2' },
      { type: 'branch', ref: 'main' },
      3
    ),
    after: repo(
      [
        c('c0', [], 'Init'),
        c('c1', ['c0'], 'Main'),
        c('c2', ['c0'], 'Feat', { laneHint: 'feature' }),
        c('c3', ['c1', 'c2'], 'Merge', { kind: 'merge' }),
      ],
      { main: 'c3', feature: 'c2' },
      { type: 'branch', ref: 'main' },
      4
    ),
  },
  {
    command: 'git rebase <upstream>',
    title: 'Replay linearly',
    description: 'Copies your branch commits on top of another branch for a clean straight history.',
    example: 'git rebase main feature',
    before: repo(
      [c('c0', [], 'Init'), c('c1', ['c0'], 'Main'), c('c2', ['c0'], 'Feat', { laneHint: 'feature' })],
      { main: 'c1', feature: 'c2' },
      { type: 'branch', ref: 'feature' },
      3
    ),
    after: repo(
      [
        c('c0', [], 'Init'),
        c('c1', ['c0'], 'Main'),
        c('c2p', ['c1'], 'Feat', { label: "c2'", kind: 'copied', laneHint: 'feature' }),
      ],
      { main: 'c1', feature: 'c2p' },
      { type: 'branch', ref: 'feature' },
      3
    ),
  },
  {
    command: 'git cherry-pick <ref>',
    title: 'Copy specific commits',
    description: 'Applies one or more commits from anywhere in the graph onto your current branch.',
    example: 'git cherry-pick c3',
    before: repo(
      [c('c0', [], 'Init'), c('c1', ['c0'], 'Main'), c('c2', ['c0'], 'WIP', { laneHint: 'bugfix' }), c('c3', ['c2'], 'Fix', { laneHint: 'bugfix' })],
      { main: 'c1', bugfix: 'c3' },
      { type: 'branch', ref: 'main' },
      4
    ),
    after: repo(
      [
        c('c0', [], 'Init'),
        c('c1', ['c0'], 'Main'),
        c('c2', ['c0'], 'WIP', { laneHint: 'bugfix' }),
        c('c3', ['c2'], 'Fix', { laneHint: 'bugfix' }),
        c('c3p', ['c1'], 'Fix', { label: "c3'", kind: 'copied' }),
      ],
      { main: 'c3p', bugfix: 'c3' },
      { type: 'branch', ref: 'main' },
      4
    ),
  },
  {
    command: 'git reset <target>',
    title: 'Rewind branch pointer',
    description: 'Moves the active branch and HEAD backward. Best for private local commits.',
    example: 'git reset HEAD~1',
    before: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Good'), c('c2', ['c1'], 'Draft')], { main: 'c2' }, { type: 'branch', ref: 'main' }, 3),
    after: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Good'), c('c2', ['c1'], 'Draft')], { main: 'c1' }, { type: 'branch', ref: 'main' }, 3),
  },
  {
    command: 'git revert <ref>',
    title: 'Safely undo by appending',
    description: 'Creates a new commit that reverses a prior commit while keeping shared history intact.',
    example: 'git revert c1',
    before: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Bad')], { main: 'c1' }, { type: 'branch', ref: 'main' }, 2),
    after: repo(
      [c('c0', [], 'Init'), c('c1', ['c0'], 'Bad'), c('c2', ['c1'], 'Revert', { kind: 'revert' })],
      { main: 'c2' },
      { type: 'branch', ref: 'main' },
      3
    ),
  },
  {
    command: 'git tag <name>',
    title: 'Stamp a permanent ref',
    description: 'Pins a fixed label to a commit to mark releases like v1.0.',
    example: 'git tag v1.0',
    before: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Release')], { main: 'c1' }, { type: 'branch', ref: 'main' }, 2),
    after: repo([c('c0', [], 'Init'), c('c1', ['c0'], 'Release')], { main: 'c1' }, { type: 'branch', ref: 'main' }, 2, { 'v1.0': 'c1' }),
  },
];

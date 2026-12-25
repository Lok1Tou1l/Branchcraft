import type { CommandResult, GitCommit, RepoState } from '../types/git';

export const AVAILABLE_COMMANDS = [
  'git commit',
  'git branch',
  'git checkout',
  'git switch',
  'git merge',
  'git rebase',
  'git cherry-pick',
  'git reset',
  'git revert',
  'git tag',
  'git status',
  'git log',
  'git help',
  'undo',
  'redo',
  'clear',
];

export function cloneState(state: RepoState): RepoState {
  const commits: Record<string, GitCommit> = {};
  for (const [id, c] of Object.entries(state.commits)) {
    commits[id] = {
      ...c,
      parents: [...c.parents],
    };
  }
  return {
    commits,
    branches: { ...state.branches },
    tags: { ...state.tags },
    head: { ...state.head },
    nextSeq: state.nextSeq,
  };
}

export function getHeadCommitId(state: RepoState): string {
  if (state.head.type === 'branch') {
    const id = state.branches[state.head.ref];
    if (id && state.commits[id]) return id;
  }
  if (state.commits[state.head.ref]) return state.head.ref;
  return Object.keys(state.commits)[0];
}

export function getAncestors(state: RepoState, commitId: string): Set<string> {
  const visited = new Set<string>();
  const stack = [commitId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (visited.has(id)) continue;
    const c = state.commits[id];
    if (!c) continue;
    visited.add(id);
    for (const p of c.parents) {
      if (!visited.has(p)) stack.push(p);
    }
  }
  return visited;
}

/** Returns true if `ancestorId` is reachable from `descendantId` (including equal). */
export function isAncestor(state: RepoState, ancestorId: string, descendantId: string): boolean {
  if (ancestorId === descendantId) return true;
  return getAncestors(state, descendantId).has(ancestorId);
}

/** Finds commits reachable from `targetId` but not from `baseId`, in topological order (oldest first). */
export function getCommitsSince(state: RepoState, baseId: string, targetId: string): GitCommit[] {
  const baseAncestors = getAncestors(state, baseId);
  const collected: GitCommit[] = [];
  const visited = new Set<string>();

  function dfs(id: string) {
    if (visited.has(id) || baseAncestors.has(id)) return;
    const c = state.commits[id];
    if (!c) return;
    visited.add(id);
    // Follow first parent to stay on the commit chain being replayed
    if (c.parents.length > 0) {
      dfs(c.parents[0]);
    }
    collected.push(c);
  }

  dfs(targetId);
  return collected;
}

/**
 * Resolves a Git revision string such as:
 * - HEAD, HEAD~1, HEAD~2, HEAD^, HEAD^2, HEAD^^
 * - branchName, branchName~1^2
 * - tagName
 * - commit ID (e.g., c0, c3, c3')
 */
export function resolveRef(state: RepoState, rawRef: string): { commitId: string | null; error?: string } {
  const ref = rawRef.trim();
  if (!ref) return { commitId: null, error: 'Empty revision reference.' };

  // Split base name from suffix operators (~n or ^n)
  const match = ref.match(/^([^~^]+)((?:[~\^]\d*)*)$/);
  if (!match) {
    return { commitId: null, error: `Invalid revision syntax: "${ref}".` };
  }

  const base = match[1];
  const modifiers = match[2] || '';

  let currentId: string | null = null;
  if (base === 'HEAD' || base === '@') {
    currentId = getHeadCommitId(state);
  } else if (state.branches[base]) {
    currentId = state.branches[base];
  } else if (state.tags[base]) {
    currentId = state.tags[base];
  } else if (state.commits[base]) {
    currentId = base;
  } else {
    // Allow matching commit label (e.g., c3')
    const byLabel = Object.values(state.commits).find((c) => c.label === base);
    if (byLabel) {
      currentId = byLabel.id;
    }
  }

  if (!currentId || !state.commits[currentId]) {
    return { commitId: null, error: `Unknown branch, tag, or commit: "${base}".` };
  }

  // Apply suffix modifiers left-to-right
  let resolvedId: string = currentId;
  const opRegex = /([~\^])(\d*)/g;
  let opMatch: RegExpExecArray | null;
  while ((opMatch = opRegex.exec(modifiers)) !== null) {
    const op = opMatch[1];
    const numStr = opMatch[2];
    if (op === '^') {
      const parentIndex = numStr === '' ? 1 : parseInt(numStr, 10);
      const commit: GitCommit | undefined = state.commits[resolvedId];
      if (!commit) return { commitId: null, error: `Commit "${resolvedId}" not found.` };
      if (parentIndex === 0) continue;
      if (parentIndex < 1 || parentIndex > commit.parents.length) {
        return {
          commitId: null,
          error: `Commit "${commit.label}" does not have parent #${parentIndex}.`,
        };
      }
      resolvedId = commit.parents[parentIndex - 1];
    } else if (op === '~') {
      const steps = numStr === '' ? 1 : parseInt(numStr, 10);
      for (let i = 0; i < steps; i++) {
        const commit: GitCommit | undefined = state.commits[resolvedId];
        if (!commit || commit.parents.length === 0) {
          return {
            commitId: null,
            error: `Cannot walk ${steps} step(s) back from "${ref}" — reached initial commit.`,
          };
        }
        resolvedId = commit.parents[0];
      }
    }
  }

  return { commitId: resolvedId };
}

function makeFreshCommitId(state: RepoState): { id: string; label: string } {
  let n = state.nextSeq;
  while (state.commits[`c${n}`]) {
    n++;
  }
  state.nextSeq = n + 1;
  return { id: `c${n}`, label: `c${n}` };
}

function makeCopiedLabel(state: RepoState, sourceLabel: string): { id: string; label: string } {
  let candidate = `${sourceLabel}'`;
  while (Object.values(state.commits).some((c) => c.label === candidate)) {
    candidate += "'";
  }
  let n = state.nextSeq;
  while (state.commits[`c${n}`]) {
    n++;
  }
  state.nextSeq = n + 1;
  // Prefer a readable id matching label if unused, else sequential c{n}
  const safeId = `c${n}`;
  return { id: safeId, label: candidate };
}

function validateRefName(name: string): string | null {
  if (!name) return 'Branch or tag name cannot be empty.';
  if (/[^a-zA-Z0-9._\-\/]/.test(name)) {
    return `Invalid name "${name}". Use letters, numbers, -, _, /, or .`;
  }
  if (name === 'HEAD') return '"HEAD" is reserved and cannot be used as a name.';
  return null;
}

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuote) {
      if (ch === inQuote) {
        inQuote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function advanceHead(state: RepoState, newCommitId: string) {
  if (state.head.type === 'branch') {
    state.branches[state.head.ref] = newCommitId;
  } else {
    state.head = { type: 'detached', ref: newCommitId };
  }
}

export function getActiveLaneHint(state: RepoState): string {
  return state.head.type === 'branch' ? state.head.ref : 'detached';
}

export function executeCommand(rawInput: string, currentState: RepoState): CommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: true, state: currentState, output: '', kind: 'info', countsAsMove: false };
  }

  const tokens = tokenize(trimmed);
  const first = tokens[0].toLowerCase();

  // Meta utility commands
  if (first === 'clear' || first === 'cls') {
    return { ok: true, state: currentState, output: '', kind: 'system', countsAsMove: false, clearTerminal: true };
  }
  if (first === 'undo') {
    return { ok: true, state: currentState, output: 'Undid last move.', kind: 'system', countsAsMove: false, action: 'undo' };
  }
  if (first === 'redo') {
    return { ok: true, state: currentState, output: 'Redid move.', kind: 'system', countsAsMove: false, action: 'redo' };
  }
  if (first === 'help' || (first === 'git' && tokens[1] === 'help')) {
    return {
      ok: true,
      state: currentState,
      kind: 'info',
      countsAsMove: false,
      output: [
        'Commands available in A Link Between Branches:',
        '  git commit [-m "msg"] [--amend]      Record a new commit on HEAD',
        '  git branch [<name> | -d <name>]      List, create, or delete branches',
        '  git branch -f <name> <target>        Force-move a branch pointer',
        '  git checkout [-b] <target>           Switch branch, create branch, or detach HEAD',
        '  git switch [-c] <branch>             Modern alias for switching branches',
        '  git merge <branch>                   Merge a branch into HEAD (fast-forward or 3-way)',
        '  git rebase <upstream> [<branch>]     Replay commits cleanly onto upstream',
        '  git cherry-pick <ref>...             Copy specific commit(s) onto HEAD',
        '  git reset <target>                   Move current branch & HEAD to target',
        '  git revert <ref>                     Create a new commit reversing a commit',
        '  git tag <name> [<ref>]               Tag a commit (or delete with -d)',
        '  git status | git log | undo | clear  Inspect state or manage history',
      ].join('\n'),
    };
  }

  // Require git prefix (be friendly if user types bare commit/branch/etc.)
  const bareGitSubcommands = new Set([
    'commit', 'branch', 'checkout', 'switch', 'merge', 'rebase',
    'cherry-pick', 'reset', 'revert', 'tag', 'status', 'log',
  ]);

  let sub: string;
  let args: string[];
  if (first === 'git') {
    if (tokens.length < 2) {
      return {
        ok: false,
        state: currentState,
        kind: 'error',
        countsAsMove: false,
        output: 'Specify a Git command. Try "git help" to see available commands.',
      };
    }
    sub = tokens[1].toLowerCase();
    args = tokens.slice(2);
  } else if (bareGitSubcommands.has(first)) {
    sub = first;
    args = tokens.slice(1);
  } else {
    return {
      ok: false,
      state: currentState,
      kind: 'error',
      countsAsMove: false,
      output: `Command not recognized: "${tokens[0]}". Try "git help" for supported commands.`,
    };
  }

  const state = cloneState(currentState);

  switch (sub) {
    case 'status': {
      const headId = getHeadCommitId(state);
      const headCommit = state.commits[headId];
      const branchNames = Object.keys(state.branches).join(', ');
      const header =
        state.head.type === 'branch'
          ? `On branch ${state.head.ref} (at ${headCommit.label})`
          : `HEAD detached at ${headCommit.label}`;
      return {
        ok: true,
        state: currentState,
        kind: 'info',
        countsAsMove: false,
        output: `${header}\nBranches: ${branchNames || 'none'}\nLatest commit: ${headCommit.label} — ${headCommit.message}`,
      };
    }

    case 'log': {
      const headId = getHeadCommitId(state);
      const lines: string[] = [];
      const visited = new Set<string>();
      const queue: string[] = [headId];
      while (queue.length > 0 && lines.length < 16) {
        const id = queue.shift()!;
        if (visited.has(id)) continue;
        visited.add(id);
        const c = state.commits[id];
        if (!c) continue;
        const refs: string[] = [];
        if (state.head.type === 'branch' && state.branches[state.head.ref] === id) {
          refs.push(`HEAD -> ${state.head.ref}`);
        } else if (state.head.type === 'detached' && state.head.ref === id) {
          refs.push('HEAD');
        }
        for (const [b, bid] of Object.entries(state.branches)) {
          if (bid === id && !(state.head.type === 'branch' && state.head.ref === b)) refs.push(b);
        }
        for (const [t, tid] of Object.entries(state.tags)) {
          if (tid === id) refs.push(`tag: ${t}`);
        }
        const refText = refs.length > 0 ? ` (${refs.join(', ')})` : '';
        lines.push(`${c.label}${refText} ${c.message}`);
        for (const p of c.parents) {
          if (!visited.has(p)) queue.push(p);
        }
      }
      return {
        ok: true,
        state: currentState,
        kind: 'info',
        countsAsMove: false,
        output: lines.join('\n'),
      };
    }

    case 'commit': {
      const amend = args.includes('--amend');
      let message = '';
      const mIdx = args.indexOf('-m');
      if (mIdx !== -1 && args[mIdx + 1]) {
        message = args[mIdx + 1];
      }

      const parentId = getHeadCommitId(state);
      const parentCommit = state.commits[parentId];

      if (amend) {
        if (!parentCommit) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: 'Nothing to amend.' };
        }
        const { id, label } = makeCopiedLabel(state, parentCommit.label);
        state.commits[id] = {
          id,
          label,
          parents: [...parentCommit.parents],
          message: message || `${parentCommit.message} (amended)`,
          originId: parentCommit.originId,
          kind: 'copied',
          laneHint: getActiveLaneHint(state),
        };
        advanceHead(state, id);
        return {
          ok: true,
          state,
          kind: 'commit',
          countsAsMove: true,
          newCommitIds: [id],
          output: `Amended commit as ${label} on ${state.head.type === 'branch' ? state.head.ref : 'detached HEAD'}.`,
        };
      }

      const { id, label } = makeFreshCommitId(state);
      state.commits[id] = {
        id,
        label,
        parents: [parentId],
        message: message || `Commit ${label}`,
        originId: id,
        kind: 'normal',
        laneHint: getActiveLaneHint(state),
      };
      advanceHead(state, id);

      const where = state.head.type === 'branch' ? state.head.ref : 'detached HEAD';
      return {
        ok: true,
        state,
        kind: 'commit',
        countsAsMove: true,
        newCommitIds: [id],
        output: `[${where} ${label}] ${state.commits[id].message}`,
      };
    }

    case 'branch': {
      if (args.length === 0) {
        const list = Object.keys(state.branches)
          .sort()
          .map((b) => {
            const active = state.head.type === 'branch' && state.head.ref === b;
            const c = state.commits[state.branches[b]];
            return `${active ? '*' : ' '} ${b} -> ${c ? c.label : '?'}`;
          })
          .join('\n');
        return {
          ok: true,
          state: currentState,
          kind: 'info',
          countsAsMove: false,
          output: list || 'No branches.',
        };
      }

      // Delete branch: git branch -d/-D <name>
      if (args[0] === '-d' || args[0] === '-D') {
        const name = args[1];
        if (!name || !state.branches[name]) {
          return {
            ok: false,
            state: currentState,
            kind: 'error',
            countsAsMove: false,
            output: `Branch "${name || ''}" does not exist.`,
          };
        }
        if (state.head.type === 'branch' && state.head.ref === name) {
          return {
            ok: false,
            state: currentState,
            kind: 'error',
            countsAsMove: false,
            output: `Cannot delete branch "${name}" because it is currently checked out.`,
          };
        }
        delete state.branches[name];
        return {
          ok: true,
          state,
          kind: 'branch',
          countsAsMove: true,
          output: `Deleted branch ${name}.`,
        };
      }

      // Force move branch: git branch -f <name> [<target>]
      if (args[0] === '-f' || args[0] === '--force') {
        const name = args[1];
        const nameErr = validateRefName(name);
        if (nameErr) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: nameErr };
        }
        const targetRef = args[2] || 'HEAD';
        const resolved = resolveRef(state, targetRef);
        if (!resolved.commitId) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Target not found.' };
        }
        state.branches[name] = resolved.commitId;
        const c = state.commits[resolved.commitId];
        return {
          ok: true,
          state,
          kind: 'branch',
          countsAsMove: true,
          output: `Moved branch ${name} to ${c.label}.`,
        };
      }

      const name = args[0];
      const nameErr = validateRefName(name);
      if (nameErr) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: nameErr };
      }
      if (state.branches[name]) {
        return {
          ok: false,
          state: currentState,
          kind: 'error',
          countsAsMove: false,
          output: `Branch "${name}" already exists. Use "git branch -f ${name} <target>" to move it.`,
        };
      }
      const targetRef = args[1] || 'HEAD';
      const resolved = resolveRef(state, targetRef);
      if (!resolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Invalid start point.' };
      }
      state.branches[name] = resolved.commitId;
      return {
        ok: true,
        state,
        kind: 'branch',
        countsAsMove: true,
        output: `Created branch ${name} at ${state.commits[resolved.commitId].label}.`,
      };
    }

    case 'checkout':
    case 'switch': {
      const createFlag = sub === 'checkout' ? '-b' : '-c';
      if (args[0] === createFlag || (sub === 'switch' && args[0] === '-C') || (sub === 'checkout' && args[0] === '-B')) {
        const force = args[0] === '-B' || args[0] === '-C';
        const name = args[1];
        const nameErr = validateRefName(name);
        if (nameErr) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: nameErr };
        }
        if (state.branches[name] && !force) {
          return {
            ok: false,
            state: currentState,
            kind: 'error',
            countsAsMove: false,
            output: `Branch "${name}" already exists.`,
          };
        }
        const targetRef = args[2] || 'HEAD';
        const resolved = resolveRef(state, targetRef);
        if (!resolved.commitId) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Invalid start point.' };
        }
        state.branches[name] = resolved.commitId;
        state.head = { type: 'branch', ref: name };
        return {
          ok: true,
          state,
          kind: 'checkout',
          countsAsMove: true,
          output: `Switched to a new branch '${name}' at ${state.commits[resolved.commitId].label}.`,
        };
      }

      const target = args[0];
      if (!target) {
        return {
          ok: false,
          state: currentState,
          kind: 'error',
          countsAsMove: false,
          output: `Specify a branch or commit: git ${sub} <target>`,
        };
      }

      // If exact branch name
      if (state.branches[target]) {
        if (state.head.type === 'branch' && state.head.ref === target) {
          return {
            ok: true,
            state: currentState,
            kind: 'info',
            countsAsMove: false,
            output: `Already on '${target}'.`,
          };
        }
        state.head = { type: 'branch', ref: target };
        return {
          ok: true,
          state,
          kind: 'checkout',
          countsAsMove: true,
          output: `Switched to branch '${target}'.`,
        };
      }

      if (sub === 'switch') {
        return {
          ok: false,
          state: currentState,
          kind: 'error',
          countsAsMove: false,
          output: `Branch "${target}" not found. Use "git switch -c ${target}" to create it, or "git checkout ${target}" to detach HEAD.`,
        };
      }

      const resolved = resolveRef(state, target);
      if (!resolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || `Cannot find "${target}".` };
      }
      state.head = { type: 'detached', ref: resolved.commitId };
      return {
        ok: true,
        state,
        kind: 'checkout',
        countsAsMove: true,
        output: `HEAD is now detached at ${state.commits[resolved.commitId].label}.`,
      };
    }

    case 'merge': {
      const targetArg = args[0];
      if (!targetArg) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: 'Specify a branch or commit to merge.' };
      }
      const resolved = resolveRef(state, targetArg);
      if (!resolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Target not found.' };
      }

      const headId = getHeadCommitId(state);
      const otherId = resolved.commitId;

      if (headId === otherId || isAncestor(state, otherId, headId)) {
        return {
          ok: true,
          state: currentState,
          kind: 'info',
          countsAsMove: false,
          output: 'Already up to date.',
        };
      }

      // Fast-forward merge if HEAD is an ancestor of target
      if (isAncestor(state, headId, otherId) && !args.includes('--no-ff')) {
        advanceHead(state, otherId);
        return {
          ok: true,
          state,
          kind: 'merge',
          countsAsMove: true,
          output: `Fast-forward to ${state.commits[otherId].label}.`,
        };
      }

      // True 3-way merge commit
      const { id, label } = makeFreshCommitId(state);
      const activeName = state.head.type === 'branch' ? state.head.ref : 'HEAD';
      state.commits[id] = {
        id,
        label,
        parents: [headId, otherId],
        message: `Merge ${targetArg} into ${activeName}`,
        originId: id,
        kind: 'merge',
        laneHint: getActiveLaneHint(state),
      };
      advanceHead(state, id);
      return {
        ok: true,
        state,
        kind: 'merge',
        countsAsMove: true,
        newCommitIds: [id],
        output: `Merged ${targetArg} into ${activeName} (created merge commit ${label}).`,
      };
    }

    case 'rebase': {
      const upstreamArg = args[0];
      if (!upstreamArg) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: 'Specify an upstream branch: git rebase <upstream> [<branch>]' };
      }
      const upstreamResolved = resolveRef(state, upstreamArg);
      if (!upstreamResolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: upstreamResolved.error || 'Upstream not found.' };
      }

      const branchArg = args[1];
      if (branchArg) {
        if (state.branches[branchArg]) {
          state.head = { type: 'branch', ref: branchArg };
        } else {
          const br = resolveRef(state, branchArg);
          if (!br.commitId) {
            return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: br.error || `Branch "${branchArg}" not found.` };
          }
          state.head = { type: 'detached', ref: br.commitId };
        }
      }

      const upstreamId = upstreamResolved.commitId;
      const headId = getHeadCommitId(state);

      if (headId === upstreamId || isAncestor(state, upstreamId, headId)) {
        return {
          ok: true,
          state: currentState,
          kind: 'info',
          countsAsMove: false,
          output: 'Current branch is already up to date.',
        };
      }

      if (isAncestor(state, headId, upstreamId)) {
        advanceHead(state, upstreamId);
        return {
          ok: true,
          state,
          kind: 'rebase',
          countsAsMove: true,
          output: `Fast-forwarded to ${state.commits[upstreamId].label}.`,
        };
      }

      // Replay unique commits onto upstreamId
      const toReplay = getCommitsSince(state, upstreamId, headId);
      const upstreamAncestors = getAncestors(state, upstreamId);
      const upstreamOrigins = new Set(
        Array.from(upstreamAncestors).map((cid) => state.commits[cid]?.originId)
      );

      let tip = upstreamId;
      const newIds: string[] = [];
      let skipped = 0;

      for (const c of toReplay) {
        // Skip duplicate patch origins that are already in upstream
        if (upstreamOrigins.has(c.originId)) {
          skipped++;
          continue;
        }
        const { id, label } = makeCopiedLabel(state, c.label);
        state.commits[id] = {
          id,
          label,
          parents: [tip],
          message: c.message,
          originId: c.originId,
          kind: 'copied',
          laneHint: getActiveLaneHint(state),
        };
        tip = id;
        newIds.push(id);
      }

      advanceHead(state, tip);
      const skipMsg = skipped > 0 ? ` (${skipped} already-applied commit skipped)` : '';
      return {
        ok: true,
        state,
        kind: 'rebase',
        countsAsMove: true,
        newCommitIds: newIds,
        output: `Rebased ${newIds.length} commit(s) onto ${state.commits[upstreamId].label}${skipMsg}.`,
      };
    }

    case 'cherry-pick': {
      if (args.length === 0) {
        return {
          ok: false,
          state: currentState,
          kind: 'error',
          countsAsMove: false,
          output: 'Specify one or more commits to copy: git cherry-pick <ref>...',
        };
      }

      const resolvedIds: string[] = [];
      for (const ref of args) {
        const res = resolveRef(state, ref);
        if (!res.commitId) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: res.error || `Commit "${ref}" not found.` };
        }
        resolvedIds.push(res.commitId);
      }

      const newIds: string[] = [];
      const labels: string[] = [];
      for (const sourceId of resolvedIds) {
        const source = state.commits[sourceId];
        const parentId = getHeadCommitId(state);
        const { id, label } = makeCopiedLabel(state, source.label);
        state.commits[id] = {
          id,
          label,
          parents: [parentId],
          message: source.message,
          originId: source.originId,
          kind: 'copied',
          laneHint: getActiveLaneHint(state),
        };
        advanceHead(state, id);
        newIds.push(id);
        labels.push(label);
      }

      return {
        ok: true,
        state,
        kind: 'cherry-pick',
        countsAsMove: true,
        newCommitIds: newIds,
        output: `Cherry-picked ${resolvedIds.length} commit(s) -> ${labels.join(', ')}.`,
      };
    }

    case 'reset': {
      const cleaned = args.filter((a) => !a.startsWith('--'));
      const targetArg = cleaned[0] || 'HEAD~1';
      const resolved = resolveRef(state, targetArg);
      if (!resolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Target not found.' };
      }
      const targetCommit = state.commits[resolved.commitId];
      advanceHead(state, resolved.commitId);
      return {
        ok: true,
        state,
        kind: 'reset',
        countsAsMove: true,
        output: `HEAD is now at ${targetCommit.label} (${targetCommit.message}).`,
      };
    }

    case 'revert': {
      const targetArg = args[0];
      if (!targetArg) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: 'Specify a commit to revert: git revert <ref>' };
      }
      const resolved = resolveRef(state, targetArg);
      if (!resolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Commit not found.' };
      }
      const targetCommit = state.commits[resolved.commitId];
      const headId = getHeadCommitId(state);
      const { id, label } = makeFreshCommitId(state);
      state.commits[id] = {
        id,
        label,
        parents: [headId],
        message: `Revert "${targetCommit.label}"`,
        originId: `revert:${targetCommit.originId}`,
        kind: 'revert',
        laneHint: getActiveLaneHint(state),
      };
      advanceHead(state, id);
      return {
        ok: true,
        state,
        kind: 'revert',
        countsAsMove: true,
        newCommitIds: [id],
        output: `Reverted ${targetCommit.label} by creating new commit ${label}.`,
      };
    }

    case 'tag': {
      if (args.length === 0) {
        const names = Object.keys(state.tags).sort();
        return {
          ok: true,
          state: currentState,
          kind: 'info',
          countsAsMove: false,
          output: names.length > 0 ? names.join('\n') : 'No tags yet.',
        };
      }
      if (args[0] === '-d') {
        const name = args[1];
        if (!name || !state.tags[name]) {
          return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: `Tag "${name || ''}" not found.` };
        }
        delete state.tags[name];
        return {
          ok: true,
          state,
          kind: 'tag',
          countsAsMove: true,
          output: `Deleted tag '${name}'.`,
        };
      }
      const name = args[0];
      const nameErr = validateRefName(name);
      if (nameErr) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: nameErr };
      }
      const targetRef = args[1] || 'HEAD';
      const resolved = resolveRef(state, targetRef);
      if (!resolved.commitId) {
        return { ok: false, state: currentState, kind: 'error', countsAsMove: false, output: resolved.error || 'Target not found.' };
      }
      state.tags[name] = resolved.commitId;
      return {
        ok: true,
        state,
        kind: 'tag',
        countsAsMove: true,
        output: `Tagged ${state.commits[resolved.commitId].label} as '${name}'.`,
      };
    }

    default:
      return {
        ok: false,
        state: currentState,
        kind: 'error',
        countsAsMove: false,
        output: `Unsupported command: "git ${sub}". Type "git help" for available commands.`,
      };
  }
}

export function getAutocompleteSuggestions(input: string, state: RepoState): string[] {
  const trimmed = input.trimStart();
  if (!trimmed) return AVAILABLE_COMMANDS.slice(0, 6);

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return AVAILABLE_COMMANDS.filter((c) => c.startsWith(parts[0]) || c.startsWith(`git ${parts[0]}`));
  }

  if (parts[0] === 'git' && parts.length === 2) {
    return AVAILABLE_COMMANDS.filter((c) => c.startsWith(trimmed));
  }

  const last = parts[parts.length - 1];
  const prefix = parts.slice(0, -1).join(' ');
  const refs = [
    ...Object.keys(state.branches),
    ...Object.keys(state.tags),
    'HEAD',
    'HEAD~1',
    'HEAD~2',
    ...Object.values(state.commits).map((c) => c.label),
  ];
  const uniqueRefs = Array.from(new Set(refs));
  return uniqueRefs
    .filter((r) => r.toLowerCase().startsWith(last.toLowerCase()))
    .map((r) => `${prefix} ${r}`);
}

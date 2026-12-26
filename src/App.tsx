import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Lightbulb,
  Redo2,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import { AreaEntrance, type AreaEntranceData } from './components/AreaEntrance';
import { CommitGraph } from './components/CommitGraph';
import { CommandTerminal } from './components/CommandTerminal';
import { CheatSheetView } from './components/CheatSheetView';
import { Footer } from './components/Footer';
import { LeaderboardView } from './components/LeaderboardView';
import { LevelsView } from './components/LevelsView';
import { NaviHintButton } from './components/NaviHintButton';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { SplashScreen } from './components/SplashScreen';
import { TopBar, type AppView } from './components/TopBar';
import { TriforceEmblem } from './components/TriforceEmblem';
import { VictoryModal } from './components/VictoryModal';
import { cloneState, executeCommand } from './git/engine';
import { LEVELS, SANDBOX_INITIAL_STATE } from './git/levels';
import { evaluateGoal } from './git/matcher';
import { getTemple, GITHUB_WORKSHOP_ICON_SRC, GREAT_FAIRY_FOUNTAIN_SRC } from './git/temples';
import type { PlayerProgress, RepoState, TerminalEntry } from './types/git';
import { syncLeaderboardScore } from './utils/leaderboard';
import { playMusic, playSound, setMusicMuted, unlockMusic } from './utils/sound';
import {
  generatePlayerId,
  loadProgress,
  loadSessionName,
  saveProgress,
  saveSessionName,
} from './utils/storage';

type CanvasMode = 'graph' | 'goal' | 'overlay';

interface HistorySnapshot {
  state: RepoState;
  moves: number;
}

/** Safely renders text with backticked inline code segments without raw HTML injection. */
function RichInlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={idx}
              className="rounded border border-[#D5E2EE] bg-[#E4EDF5] px-1.5 py-0.5 font-mono text-[0.85em] font-medium text-[#152431]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [sessionName, setSessionName] = useState<string>(() => loadSessionName());
  const [leaderboardSyncVersion, setLeaderboardSyncVersion] = useState<number>(0);
  const [leaderboardSyncState, setLeaderboardSyncState] = useState<'idle' | 'syncing' | 'saved'>('idle');
  const [view, setView] = useState<AppView>('play');
  const [showSplash, setShowSplash] = useState<boolean>(true);

  // Start on the first unsolved level, or level 1 if all solved
  const initialLevelIdx = useMemo(() => {
    const p = loadProgress();
    const idx = LEVELS.findIndex((l) => !p.levels[l.id]?.solved);
    return idx === -1 ? 0 : idx;
  }, []);

  const [levelIdx, setLevelIdx] = useState<number>(initialLevelIdx);
  const currentLevel = LEVELS[levelIdx];

  // Active puzzle state & undo/redo stacks
  const [repoState, setRepoState] = useState<RepoState>(() => cloneState(LEVELS[initialLevelIdx].initialState));
  const [moves, setMoves] = useState<number>(0);
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);
  const [terminalEntries, setTerminalEntries] = useState<TerminalEntry[]>([]);
  const [hintsRevealed, setHintsRevealed] = useState<number>(0);
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('graph');
  const [selectedCommitId, setSelectedCommitId] = useState<string | null>(null);
  const [newCommitIds, setNewCommitIds] = useState<Set<string>>(new Set());
  const [showVictory, setShowVictory] = useState<boolean>(false);
  const [lastVictoryXp, setLastVictoryXp] = useState<number>(0);
  const [lastVictoryStars, setLastVictoryStars] = useState<number>(0);
  const [hasCelebratedCurrent, setHasCelebratedCurrent] = useState<boolean>(false);

  // Separate Sandbox state
  const [sandboxState, setSandboxState] = useState<RepoState>(() => cloneState(SANDBOX_INITIAL_STATE));
  const [sandboxUndo, setSandboxUndo] = useState<RepoState[]>([]);
  const [sandboxRedo, setSandboxRedo] = useState<RepoState[]>([]);
  const [sandboxEntries, setSandboxEntries] = useState<TerminalEntry[]>([]);
  const [sandboxSelectedId, setSandboxSelectedId] = useState<string | null>(null);
  const [sandboxNewIds, setSandboxNewIds] = useState<Set<string>>(new Set());
  const [sandboxTemple, setSandboxTemple] = useState<number>(1);

  const entryCounter = useRef(0);
  const victoryTimer = useRef<number | null>(null);
  const popTimer = useRef<number | null>(null);
  const endingMusicTimer = useRef<number | null>(null);
  const entranceKeyRef = useRef(0);
  const prevAreaIdRef = useRef<string | null>(null);
  const [areaEntrance, setAreaEntrance] = useState<AreaEntranceData | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    setMusicMuted(progress.muted);
  }, [progress.muted]);

  useEffect(() => {
    return () => {
      if (victoryTimer.current) window.clearTimeout(victoryTimer.current);
      if (popTimer.current) window.clearTimeout(popTimer.current);
      if (endingMusicTimer.current) window.clearTimeout(endingMusicTimer.current);
    };
  }, []);

  const evaluation = useMemo(
    () => evaluateGoal(repoState, currentLevel.targetState, currentLevel.rules),
    [repoState, currentLevel]
  );

  // Trigger victory flow once when objectives become met
  useEffect(() => {
    if (view !== 'play') return;
    if (!evaluation.solved || hasCelebratedCurrent || moves === 0) return;

    setHasCelebratedCurrent(true);
    const stars = moves <= currentLevel.par ? 3 : moves <= currentLevel.par + 2 ? 2 : 1;

    setProgress((prev) => {
      const existing = prev.levels[currentLevel.id];
      const alreadySolved = Boolean(existing?.solved);
      const earnedXp = alreadySolved
        ? stars > (existing?.stars ?? 0)
          ? Math.round(currentLevel.xp * 0.25)
          : 0
        : Math.max(40, currentLevel.xp - hintsRevealed * 20);

      setLastVictoryXp(earnedXp);
      setLastVictoryStars(stars);

      const today = new Date().toISOString().slice(0, 10);
      const nextStreak =
        prev.lastSolvedDate === today
          ? prev.streak
          : prev.lastSolvedDate
          ? prev.streak + 1
          : 1;

      return {
        ...prev,
        xp: prev.xp + earnedXp,
        streak: nextStreak,
        lastSolvedDate: today,
        levels: {
          ...prev.levels,
          [currentLevel.id]: {
            solved: true,
            bestMoves: existing ? Math.min(existing.bestMoves, moves) : moves,
            stars: existing ? Math.max(existing.stars, stars) : stars,
            hintsUsed: existing ? Math.min(existing.hintsUsed, hintsRevealed) : hintsRevealed,
          },
        },
      };
    });

    if (victoryTimer.current) window.clearTimeout(victoryTimer.current);
    victoryTimer.current = window.setTimeout(() => {
      playSound('victory', progress.muted);
      setShowVictory(true);
    }, 320);
  }, [evaluation.solved, hasCelebratedCurrent, moves, currentLevel, hintsRevealed, view, progress.muted]);

  function makeEntryId(): string {
    entryCounter.current += 1;
    return `e-${entryCounter.current}`;
  }

  function flashNewCommits(ids: string[] | undefined, setter: (s: Set<string>) => void) {
    if (!ids || ids.length === 0) return;
    setter(new Set(ids));
    if (popTimer.current) window.clearTimeout(popTimer.current);
    popTimer.current = window.setTimeout(() => setter(new Set()), 420);
  }

  function loadLevel(index: number) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    if (victoryTimer.current) window.clearTimeout(victoryTimer.current);
    setLevelIdx(safeIdx);
    setRepoState(cloneState(LEVELS[safeIdx].initialState));
    setMoves(0);
    setUndoStack([]);
    setRedoStack([]);
    setTerminalEntries([]);
    setHintsRevealed(0);
    setCanvasMode('graph');
    setSelectedCommitId(null);
    setShowVictory(false);
    setHasCelebratedCurrent(false);
    setNewCommitIds(new Set());
  }

  function handleUndoPuzzle() {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { state: cloneState(repoState), moves }]);
    setUndoStack((u) => u.slice(0, -1));
    setRepoState(cloneState(prev.state));
    setMoves(prev.moves);
    setSelectedCommitId(null);
    setShowVictory(false);
    setHasCelebratedCurrent(false);
    playSound('checkout', progress.muted);
  }

  function handleRedoPuzzle() {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { state: cloneState(repoState), moves }]);
    setRedoStack((r) => r.slice(0, -1));
    setRepoState(cloneState(next.state));
    setMoves(next.moves);
    setSelectedCommitId(null);
    playSound('checkout', progress.muted);
  }

  function handlePuzzleCommand(rawCmd: string) {
    const res = executeCommand(rawCmd, repoState);

    if (res.clearTerminal) {
      setTerminalEntries([]);
      return;
    }
    if (res.action === 'undo') {
      handleUndoPuzzle();
      setTerminalEntries((prev) => [
        ...prev,
        { id: makeEntryId(), input: rawCmd, output: undoStack.length ? 'Undid last move.' : 'Nothing to undo.', ok: undoStack.length > 0, kind: 'system' },
      ]);
      return;
    }
    if (res.action === 'redo') {
      handleRedoPuzzle();
      setTerminalEntries((prev) => [
        ...prev,
        { id: makeEntryId(), input: rawCmd, output: redoStack.length ? 'Redid move.' : 'Nothing to redo.', ok: redoStack.length > 0, kind: 'system' },
      ]);
      return;
    }

    setTerminalEntries((prev) => [
      ...prev,
      { id: makeEntryId(), input: rawCmd, output: res.output, ok: res.ok, kind: res.kind },
    ]);

    if (!res.ok) {
      playSound('error', progress.muted);
      return;
    }

    if (res.countsAsMove) {
      setUndoStack((u) => [...u, { state: cloneState(repoState), moves }]);
      setRedoStack([]);
      setRepoState(res.state);
      setMoves((m) => m + 1);
      setSelectedCommitId(null);
      flashNewCommits(res.newCommitIds, setNewCommitIds);

      if (res.kind === 'commit' || res.kind === 'cherry-pick' || res.kind === 'revert') {
        playSound('commit', progress.muted);
      } else if (res.kind === 'merge') {
        playSound('merge', progress.muted);
      } else if (res.kind === 'rebase') {
        playSound('rebase', progress.muted);
      } else if (res.kind === 'branch' || res.kind === 'tag') {
        playSound('branch', progress.muted);
      } else {
        playSound('checkout', progress.muted);
      }
    }
  }

  function handleSandboxUndo() {
    if (sandboxUndo.length === 0) return;
    const prev = sandboxUndo[sandboxUndo.length - 1];
    setSandboxRedo((r) => [...r, cloneState(sandboxState)]);
    setSandboxUndo((u) => u.slice(0, -1));
    setSandboxState(cloneState(prev));
    playSound('checkout', progress.muted);
  }

  function handleSandboxRedo() {
    if (sandboxRedo.length === 0) return;
    const next = sandboxRedo[sandboxRedo.length - 1];
    setSandboxUndo((u) => [...u, cloneState(sandboxState)]);
    setSandboxRedo((r) => r.slice(0, -1));
    setSandboxState(cloneState(next));
    playSound('checkout', progress.muted);
  }

  function handleSandboxCommand(rawCmd: string, baseOverride?: RepoState) {
    const activeState = baseOverride ?? sandboxState;
    const res = executeCommand(rawCmd, activeState);

    if (res.clearTerminal) {
      setSandboxEntries([]);
      return;
    }
    if (res.action === 'undo') {
      handleSandboxUndo();
      return;
    }
    if (res.action === 'redo') {
      handleSandboxRedo();
      return;
    }

    setSandboxEntries((prev) => [
      ...prev,
      { id: makeEntryId(), input: rawCmd, output: res.output, ok: res.ok, kind: res.kind },
    ]);

    if (!res.ok) {
      playSound('error', progress.muted);
      return;
    }

    if (res.countsAsMove) {
      setSandboxUndo((u) => [...u, cloneState(activeState)]);
      setSandboxRedo([]);
      setSandboxState(res.state);
      setSandboxSelectedId(null);
      flashNewCommits(res.newCommitIds, setSandboxNewIds);
      if (res.kind === 'merge' || res.kind === 'rebase') playSound(res.kind, progress.muted);
      else if (res.kind === 'commit' || res.kind === 'cherry-pick') playSound('commit', progress.muted);
      else if (res.kind === 'branch' || res.kind === 'tag') playSound('branch', progress.muted);
      else playSound('checkout', progress.muted);
    }
  }

  function handleTryInSandbox(initialState: RepoState, command: string) {
    const cloned = cloneState(initialState);
    setSandboxState(cloned);
    setSandboxUndo([]);
    setSandboxRedo([]);
    setSandboxEntries([]);
    setSandboxSelectedId(null);
    setView('sandbox');
    window.setTimeout(() => {
      handleSandboxCommand(command, cloned);
    }, 120);
  }

  const solvedCount = LEVELS.filter((l) => progress.levels[l.id]?.solved).length;
  const totalStars = LEVELS.reduce((acc, l) => acc + (progress.levels[l.id]?.stars ?? 0), 0);
  const currentLevelSaved = progress.levels[currentLevel.id];
  const currentTemple = getTemple(currentLevel.chapterNumber);

  const clearedTemples = useMemo(() => {
    const cleared = new Set<number>();
    for (const num of [1, 2, 3, 4]) {
      const chapLevels = LEVELS.filter((l) => l.chapterNumber === num);
      if (chapLevels.length > 0 && chapLevels.every((l) => progress.levels[l.id]?.solved)) {
        cleared.add(num);
      }
    }
    return cleared;
  }, [progress.levels]);

  const allTemplesCleared = clearedTemples.size === 4;

  const templeJustCleared = useMemo(() => {
    if (!showVictory) return false;
    const chapLevels = LEVELS.filter((l) => l.chapterNumber === currentLevel.chapterNumber);
    const isLastInTemple = chapLevels[chapLevels.length - 1]?.id === currentLevel.id;
    return isLastInTemple && clearedTemples.has(currentLevel.chapterNumber);
  }, [showVictory, currentLevel, clearedTemples]);

  const isEndingVictory =
    showVictory && (allTemplesCleared || levelIdx === LEVELS.length - 1);

  // Sync background soundtrack: Great Fairy Fountain at beginning/end/hubs, temple OST inside each temple
  useEffect(() => {
    if (endingMusicTimer.current) {
      window.clearTimeout(endingMusicTimer.current);
      endingMusicTimer.current = null;
    }

    if (showSplash) {
      playMusic(GREAT_FAIRY_FOUNTAIN_SRC, progress.muted, 0.36);
      return;
    }

    if (isEndingVictory) {
      // Let the Zelda Secret Sound chime finish cleanly before transitioning into Great Fairy Fountain
      endingMusicTimer.current = window.setTimeout(() => {
        playMusic(GREAT_FAIRY_FOUNTAIN_SRC, progress.muted, 0.38);
      }, 1950);
      return;
    }

    if (view === 'play') {
      playMusic(currentTemple.musicSrc, progress.muted, 0.32);
    } else if (view === 'sandbox') {
      playMusic(getTemple(sandboxTemple).musicSrc, progress.muted, 0.3);
    } else {
      playMusic(GREAT_FAIRY_FOUNTAIN_SRC, progress.muted, 0.3);
    }
  }, [showSplash, isEndingVictory, view, currentTemple.musicSrc, sandboxTemple, progress.muted]);

  const handleEntranceComplete = useCallback((finishedKey: number) => {
    setAreaEntrance((prev) => (prev && prev.key === finishedKey ? null : prev));
  }, []);

  // Show Zelda-style area entrance banner when entering a section, temple, or sandbox dungeon theme
  useEffect(() => {
    if (showSplash) {
      prevAreaIdRef.current = null;
      setAreaEntrance(null);
      return;
    }

    const activeAreaId =
      view === 'play'
        ? `play-${currentTemple.chapterNumber}`
        : view === 'sandbox'
        ? `sandbox-${sandboxTemple}`
        : view;

    if (prevAreaIdRef.current === activeAreaId) return;
    prevAreaIdRef.current = activeAreaId;

    const TEMPLE_ENTRANCE_ACCENTS: Record<number, string> = {
      1: '#4EC88A',
      2: '#EE7B4D',
      3: '#5CB2E8',
      4: '#A996EA',
    };

    entranceKeyRef.current += 1;
    const nextKey = entranceKeyRef.current;

    if (view === 'play') {
      setAreaEntrance({
        key: nextKey,
        eyebrow: `Sacred Temple ${currentTemple.chapterNumber} · ${currentTemple.relicName}`,
        title: currentTemple.name,
        subtitle: `Trial ${currentLevel.number}: ${currentLevel.title}`,
        accentColor: TEMPLE_ENTRANCE_ACCENTS[currentTemple.chapterNumber] ?? '#D4A12A',
      });
    } else if (view === 'levels') {
      setAreaEntrance({
        key: nextKey,
        eyebrow: 'Map of Hyrule',
        title: 'The Four Temples',
        subtitle: 'Choose your next sacred branch trial',
        accentColor: '#D4A12A',
      });
    } else if (view === 'leaderboard') {
      setAreaEntrance({
        key: nextKey,
        eyebrow: 'Chronicles of Hyrule',
        title: 'Hall of Heroes',
        subtitle: 'Champions of the Golden Triforce',
        accentColor: '#E5B742',
      });
    } else if (view === 'sandbox') {
      const theme = getTemple(sandboxTemple);
      setAreaEntrance({
        key: nextKey,
        eyebrow: 'Training Grounds',
        title: theme.name,
        subtitle: 'Free Sandbox — experiment with any branch',
        accentColor: TEMPLE_ENTRANCE_ACCENTS[sandboxTemple] ?? '#D4A12A',
      });
    } else {
      setAreaEntrance({
        key: nextKey,
        eyebrow: 'Sacred Archive',
        title: "Sage's Grimoire",
        subtitle: 'Git incantations & visual diagrams',
        accentColor: '#D4A12A',
      });
    }
  }, [
    showSplash,
    view,
    currentTemple.chapterNumber,
    currentTemple.name,
    currentTemple.relicName,
    currentLevel.number,
    currentLevel.title,
    sandboxTemple,
  ]);

  // Auto-sync leaderboard score whenever a session name is locked or progress updates
  useEffect(() => {
    const activeName = sessionName.trim();
    if (!activeName) return;

    let cancelled = false;
    setLeaderboardSyncState('syncing');

    syncLeaderboardScore({
      playerId: progress.playerId,
      playerName: activeName,
      xp: progress.xp,
      solvedCount,
      totalStars,
      streak: progress.streak,
    }).then(() => {
      if (cancelled) return;
      setLeaderboardSyncState('saved');
      setLeaderboardSyncVersion((v) => v + 1);
    });

    return () => {
      cancelled = true;
    };
  }, [sessionName, progress.playerId, progress.xp, solvedCount, totalStars, progress.streak]);

  function handleLockSessionName(rawName: string): string {
    // Allow strictly one hero name per session
    if (sessionName) return sessionName;

    const cleaned = rawName
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 28);
    if (!cleaned) return '';

    saveSessionName(cleaned);
    setSessionName(cleaned);

    const sameHero =
      progress.playerName.trim().toLowerCase() === cleaned.toLowerCase();

    if (sameHero) {
      setProgress((prev) => ({ ...prev, playerName: cleaned }));
    } else {
      setProgress((prev) => ({
        playerId: generatePlayerId(),
        playerName: cleaned,
        levels: {},
        xp: 0,
        streak: 0,
        lastSolvedDate: null,
        muted: prev.muted,
      }));
      loadLevel(0);
    }

    return cleaned;
  }

  function handleToggleMute() {
    const nextMuted = !progress.muted;
    setProgress((p) => ({ ...p, muted: nextMuted }));
    setMusicMuted(nextMuted);
    if (!nextMuted) {
      unlockMusic();
    }
  }

  const primaryLabel =
    view === 'play'
      ? 'Reset Level'
      : view === 'sandbox'
      ? 'Reset Sandbox'
      : 'Continue Playing';

  function handlePrimaryAction() {
    if (view === 'play') {
      loadLevel(levelIdx);
    } else if (view === 'sandbox') {
      setSandboxState(cloneState(SANDBOX_INITIAL_STATE));
      setSandboxUndo([]);
      setSandboxRedo([]);
      setSandboxEntries([]);
      setSandboxSelectedId(null);
    } else {
      setView('play');
    }
  }

  return (
    <div className="relative min-h-screen bg-transparent text-[#152431] flex flex-col">
      {!showSplash && <SnowfallOverlay tone="light" className="z-20" />}
      <TopBar
        view={view}
        onNavigate={setView}
        primaryLabel={primaryLabel}
        onPrimaryAction={handlePrimaryAction}
        muted={progress.muted}
        onToggleMute={handleToggleMute}
      />

      {/* ─── PLAY VIEW ─────────────────────────────────────────────── */}
      {view === 'play' && (
        <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
          {/* Official Workshop Active Temple Banner */}
          <div
            className={`relative mb-5 overflow-hidden rounded-xl border border-[#9EB7CE] bg-gradient-to-r shadow-sm ${currentTemple.bannerGradient}`}
          >
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-4">
                <img
                  src={GITHUB_WORKSHOP_ICON_SRC}
                  alt="GitHub Workshop logo"
                  className="hidden sm:block h-11 w-11 rounded-xl border border-amber-300/60 object-contain shrink-0 shadow-md"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200 tabular-nums">
                    {sessionName && (
                      <>
                        <span className="font-semibold text-white">Hero {sessionName}</span>
                        <span aria-hidden="true" className="text-amber-200/50">·</span>
                      </>
                    )}
                    <span className="font-semibold tracking-wider">{currentTemple.name}</span>
                    <span aria-hidden="true" className="text-amber-200/50">·</span>
                    <span>{currentTemple.relicName}</span>
                    <span aria-hidden="true" className="text-amber-200/50">·</span>
                    <span>Trial {currentLevel.number} of {LEVELS.length}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-100 tabular-nums">
                    <span>Par {currentLevel.par} moves</span>
                    <span aria-hidden="true" className="text-slate-300/60">·</span>
                    <span>Moves <strong className="font-semibold text-white">{moves}</strong></span>
                    <span aria-hidden="true" className="text-slate-300/60">·</span>
                    <span>{progress.xp} XP · {solvedCount}/{LEVELS.length} cleared</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={currentTemple.logoSrc}
                  alt={currentTemple.logoAlt}
                  className="hidden xl:block h-7 w-auto object-contain opacity-90"
                  referrerPolicy="no-referrer"
                />
                <div className="hidden md:block">
                  <TriforceEmblem clearedTemples={clearedTemples} size="sm" dark />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => loadLevel(levelIdx - 1)}
                    disabled={levelIdx === 0}
                    className="flex cursor-pointer items-center gap-1 rounded-md border border-sky-200/35 bg-[#0C1926]/80 px-2.5 py-1.5 text-xs font-medium text-[#EFF6FC] transition-colors hover:border-amber-300/75 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Previous trial"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => loadLevel(levelIdx + 1)}
                    disabled={levelIdx === LEVELS.length - 1}
                    className="flex cursor-pointer items-center gap-1 rounded-md border border-sky-200/35 bg-[#0C1926]/80 px-2.5 py-1.5 text-xs font-medium text-[#EFF6FC] transition-colors hover:border-amber-300/75 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next trial"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Two-Zone Interactive Sandbox Grid */}
          <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_390px] items-start">
            {/* LEFT STAGE: Interactive Commit Graph + Terminal */}
            <section className="flex min-w-0 flex-col gap-4">
              <div className="overflow-hidden rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 backdrop-blur-sm">
                {/* Graph Stage Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5E2EE] px-4 py-2.5">
                  <div
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E4EDF5] p-1"
                    role="tablist"
                    aria-label="Graph display mode"
                  >
                    {(
                      [
                        { id: 'graph', label: 'Your Graph' },
                        { id: 'goal', label: 'Target Goal' },
                        { id: 'overlay', label: 'Overlay' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        role="tab"
                        aria-selected={canvasMode === mode.id}
                        onClick={() => setCanvasMode(mode.id)}
                        className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                          canvasMode === mode.id
                            ? 'bg-[#F8FBFE] text-[#152431] shadow-sm'
                            : 'text-[#4A6073] hover:text-[#152431]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleUndoPuzzle}
                      disabled={undoStack.length === 0}
                      className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#4A6073] transition-colors hover:bg-[#E4EDF5] hover:text-[#152431] disabled:cursor-not-allowed disabled:opacity-40"
                      title="Undo last move"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRedoPuzzle}
                      disabled={redoStack.length === 0}
                      className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#4A6073] transition-colors hover:bg-[#E4EDF5] hover:text-[#152431] disabled:cursor-not-allowed disabled:opacity-40"
                      title="Redo move"
                    >
                      <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Redo</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className="cursor-pointer rounded-md p-1.5 text-[#4A6073] transition-colors hover:bg-[#E4EDF5] hover:text-[#152431]"
                      aria-label={progress.muted ? 'Unmute music and sounds' : 'Mute music and sounds'}
                      title={progress.muted ? 'Unmute music & sounds' : 'Mute music & sounds'}
                    >
                      {progress.muted ? (
                        <VolumeX className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Main Pixel Dungeon Canvas */}
                {canvasMode === 'goal' ? (
                  <div className="relative">
                    <div className="border-b border-[#C8931E]/60 bg-[#EDF4FA] px-4 py-1.5 text-xs font-medium text-[#32495C]">
                      Viewing target shrine layout — switch back to Your Graph to guide Link.
                    </div>
                    <CommitGraph
                      state={currentLevel.targetState}
                      templeNumber={currentLevel.chapterNumber}
                      interactive={false}
                    />
                  </div>
                ) : (
                  <CommitGraph
                    state={repoState}
                    templeNumber={currentLevel.chapterNumber}
                    ghostState={currentLevel.targetState}
                    showGhost={canvasMode === 'overlay'}
                    newCommitIds={newCommitIds}
                    selectedCommitId={selectedCommitId}
                    onSelectCommit={setSelectedCommitId}
                    onQuickCommand={handlePuzzleCommand}
                  />
                )}

                {/* Subtle graph caption */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D5E2EE] bg-[#EDF4FA]/90 px-4 py-2 text-xs text-[#60778B]">
                  <span>Click any commit to inspect or act on it. Click a branch label to switch.</span>
                  <span className="font-mono">
                    {Object.keys(repoState.commits).length} commits · {Object.keys(repoState.branches).length} branches
                  </span>
                </div>
              </div>

              {/* Integrated Command Terminal */}
              <CommandTerminal
                repoState={repoState}
                entries={terminalEntries}
                onRunCommand={handlePuzzleCommand}
              />
            </section>

            {/* RIGHT DECK: Puzzle Briefing, Goal Preview, Objectives & Hints */}
            <aside className="flex flex-col gap-5">
              {/* Briefing Card */}
              <div className="rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 p-6 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-2 text-xs text-[#60778B] tabular-nums">
                  <span>{String(currentLevel.number).padStart(2, '0')}. {currentLevel.chapter}</span>
                  {currentLevelSaved?.solved && (
                    <span className="inline-flex items-center gap-0.5 text-amber-500" aria-label={`Best: ${currentLevelSaved.stars} stars`}>
                      {[1, 2, 3].map((i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i <= currentLevelSaved.stars ? 'fill-[#D99B16] text-[#B8800E]' : 'text-[#C2D4E4]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  )}
                </div>

                <h1 className="mt-2 font-display text-2xl font-bold tracking-wide text-[#152431]">
                  {currentLevel.title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#4A6073]">
                  <RichInlineText text={currentLevel.goalText} />
                </p>

                {/* Objectives Checklist */}
                <div className="mt-5 border-t border-[#D5E2EE] pt-4">
                  <h2 className="text-xs font-semibold text-[#32495C]">Objectives</h2>
                  <ul className="mt-2.5 space-y-2">
                    {evaluation.objectives.map((obj) => (
                      <li key={obj.id} className="flex items-start gap-2 text-sm">
                        {obj.met ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E6B]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#AFC4D6]"
                            aria-hidden="true"
                          />
                        )}
                        <span className={obj.met ? 'text-[#1B5E6B] font-medium' : 'text-[#32495C]'}>
                          {obj.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Live Mini Target Preview */}
                <div className="mt-5 border-t border-[#D5E2EE] pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-xs font-semibold text-[#32495C]">Target graph</h2>
                    <button
                      type="button"
                      onClick={() => setCanvasMode(canvasMode === 'goal' ? 'graph' : 'goal')}
                      className="cursor-pointer text-xs font-semibold text-[#1B5E6B] hover:text-[#154C57]"
                    >
                      {canvasMode === 'goal' ? 'Show yours' : 'Expand'}
                    </button>
                  </div>
                  <div className="overflow-hidden rounded-lg border border-[#9EB7CE]">
                    <CommitGraph
                      state={currentLevel.targetState}
                      templeNumber={currentLevel.chapterNumber}
                      mini
                      interactive={false}
                    />
                  </div>
                </div>
              </div>

              {/* Progressive 3-Tier Hints */}
              <div className="rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 p-5 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#152431]">
                    <Lightbulb className="h-4 w-4 text-[#C8931E]" aria-hidden="true" />
                    <span>Sage Hints</span>
                  </h2>
                  {hintsRevealed < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('hint', progress.muted);
                        setHintsRevealed((h) => Math.min(3, h + 1));
                      }}
                      className="cursor-pointer whitespace-nowrap rounded-md border border-[#C2D4E4] bg-[#EDF4FA] px-2.5 py-1 text-xs font-semibold text-[#32495C] transition-colors hover:border-[#1B5E6B] hover:bg-[#E7F3F5] hover:text-[#1B5E6B]"
                    >
                      {hintsRevealed === 0 ? 'Show hint 1' : `Show hint ${hintsRevealed + 1}`}
                    </button>
                  )}
                </div>

                {hintsRevealed === 0 ? (
                  <p className="mt-2 text-xs text-[#60778B]">
                    Stuck? Reveal up to three progressive hints, ending with the exact commands.
                  </p>
                ) : (
                  <ol className="mt-3 space-y-2.5">
                    {currentLevel.hints.slice(0, hintsRevealed).map((hint, idx) => (
                      <li key={idx} className="rounded-lg border border-[#D5E2EE] bg-[#EDF4FA] px-3 py-2 text-xs leading-relaxed text-[#32495C]">
                        <span className="font-semibold text-[#152431]">{idx + 1}. </span>
                        <RichInlineText text={hint} />
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {/* Repo Pointer Snapshot */}
              <div className="rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 p-5 backdrop-blur-sm">
                <h2 className="text-sm font-semibold text-[#152431]">Current pointers</h2>
                <dl className="mt-3 space-y-2 text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#60778B]">HEAD</dt>
                    <dd className="font-mono font-medium text-[#152431]">
                      {repoState.head.type === 'branch'
                        ? `→ ${repoState.head.ref}`
                        : `detached (${repoState.commits[repoState.head.ref]?.label ?? '?'})`}
                    </dd>
                  </div>
                  {Object.entries(repoState.branches)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([bName, bid]) => (
                      <div key={bName} className="flex items-center justify-between gap-3">
                        <dt className="font-mono text-[#4A6073]">{bName}</dt>
                        <dd className="font-mono text-[#152431]">{repoState.commits[bid]?.label ?? '?'}</dd>
                      </div>
                    ))}
                  {Object.entries(repoState.tags)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([tName, tid]) => (
                      <div key={`tag-${tName}`} className="flex items-center justify-between gap-3 border-t border-[#D5E2EE] pt-1.5">
                        <dt className="font-mono text-[#60778B]">tag: {tName}</dt>
                        <dd className="font-mono text-[#152431]">{repoState.commits[tid]?.label ?? '?'}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            </aside>
          </div>
        </main>
      )}

      {/* ─── LEVELS VIEW ───────────────────────────────────────────── */}
      {view === 'levels' && (
        <LevelsView
          levels={LEVELS}
          progress={progress}
          currentLevelId={currentLevel.id}
          onSelectLevel={(id) => {
            const idx = LEVELS.findIndex((l) => l.id === id);
            if (idx !== -1) {
              loadLevel(idx);
              setView('play');
            }
          }}
        />
      )}

      {/* ─── SANDBOX VIEW ──────────────────────────────────────────── */}
      {view === 'sandbox' && (
        <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#152431]">
                Free Sandbox
              </h1>
              <p className="mt-1 text-sm text-[#4A6073]">
                Experiment freely with branching, merging, rebasing, cherry-picking, resetting, reverting, and tagging.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center gap-1 rounded-lg border border-[#C2D4E4] bg-[#E4EDF5]/90 p-1 backdrop-blur-sm"
                role="tablist"
                aria-label="Choose sandbox dungeon theme"
              >
                {([
                  { id: 1, label: 'Forest' },
                  { id: 2, label: 'Fire' },
                  { id: 3, label: 'Water' },
                  { id: 4, label: 'Time' },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={sandboxTemple === t.id}
                    onClick={() => setSandboxTemple(t.id)}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      sandboxTemple === t.id
                        ? 'bg-[#F8FBFE] text-[#152431] shadow-sm'
                        : 'text-[#4A6073] hover:text-[#152431]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleSandboxUndo}
                disabled={sandboxUndo.length === 0}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C2D4E4] bg-[#F8FBFE]/95 px-3 py-1.5 text-xs font-medium text-[#32495C] hover:bg-[#E4EDF5] disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={handleSandboxRedo}
                disabled={sandboxRedo.length === 0}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C2D4E4] bg-[#F8FBFE]/95 px-3 py-1.5 text-xs font-medium text-[#32495C] hover:bg-[#E4EDF5] disabled:opacity-40"
              >
                <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Redo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSandboxState(cloneState(SANDBOX_INITIAL_STATE));
                  setSandboxUndo([]);
                  setSandboxRedo([]);
                  setSandboxEntries([]);
                  setSandboxSelectedId(null);
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C2D4E4] bg-[#F8FBFE]/95 px-3 py-1.5 text-xs font-medium text-[#32495C] hover:bg-[#E4EDF5]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fresh repo</span>
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-4">
            <div className="overflow-hidden rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 backdrop-blur-sm">
              <CommitGraph
                state={sandboxState}
                templeNumber={sandboxTemple}
                newCommitIds={sandboxNewIds}
                selectedCommitId={sandboxSelectedId}
                onSelectCommit={setSandboxSelectedId}
                onQuickCommand={(cmd) => handleSandboxCommand(cmd)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D5E2EE] bg-[#EDF4FA]/90 px-4 py-2 text-xs text-[#60778B]">
                <span>Click any commit node for quick checkout, cherry-pick, revert, or reset actions.</span>
                <span className="font-mono">
                  {Object.keys(sandboxState.commits).length} commits · {Object.keys(sandboxState.branches).length} branches · {Object.keys(sandboxState.tags).length} tags
                </span>
              </div>
            </div>

            <CommandTerminal
              repoState={sandboxState}
              entries={sandboxEntries}
              onRunCommand={(cmd) => handleSandboxCommand(cmd)}
            />
          </div>
        </main>
      )}

      {/* ─── LEADERBOARD VIEW ──────────────────────────────────────── */}
      {view === 'leaderboard' && (
        <LeaderboardView
          progress={progress}
          sessionName={sessionName}
          solvedCount={solvedCount}
          totalStars={totalStars}
          totalLevels={LEVELS.length}
          syncVersion={leaderboardSyncVersion}
          syncState={leaderboardSyncState}
          onOpenNamePrompt={() => setShowSplash(true)}
        />
      )}

      {/* ─── CHEAT SHEET VIEW ──────────────────────────────────────── */}
      {view === 'cheatsheet' && <CheatSheetView onTryInSandbox={handleTryInSandbox} />}

      <Footer onNavigate={setView} onShowSplash={() => setShowSplash(true)} />

      {/* ─── SPLASH SCREEN ─────────────────────────────────────────── */}
      {showSplash && (
        <SplashScreen
          sessionName={sessionName}
          defaultName={progress.playerName}
          muted={progress.muted}
          onToggleMute={handleToggleMute}
          onStart={(name) => {
            if (!handleLockSessionName(name)) return;
            unlockMusic();
            setShowSplash(false);
            setView('play');
          }}
          onViewLeaderboard={(name) => {
            if (!handleLockSessionName(name)) return;
            unlockMusic();
            setShowSplash(false);
            setView('leaderboard');
          }}
        />
      )}

      {/* ─── VICTORY MODAL ─────────────────────────────────────────── */}
      {showVictory && (
        <VictoryModal
          level={currentLevel}
          moves={moves}
          stars={lastVictoryStars}
          earnedXp={lastVictoryXp}
          hasNextLevel={levelIdx < LEVELS.length - 1}
          clearedTemples={clearedTemples}
          templeJustCleared={templeJustCleared}
          allTemplesCleared={allTemplesCleared}
          onNext={() => loadLevel(levelIdx + 1)}
          onReplay={() => loadLevel(levelIdx)}
          onViewLevels={() => {
            setShowVictory(false);
            setView('levels');
          }}
        />
      )}
      {/* ─── ZELDA AREA ENTRANCE BANNER ────────────────────────────── */}
      {!showSplash && (
        <AreaEntrance area={areaEntrance} onComplete={handleEntranceComplete} />
      )}

      {/* ─── FLOATING NAVI HINT BUTTON ─────────────────────────────── */}
      {!showSplash && !showVictory && view === 'play' && (
        <NaviHintButton
          levelId={currentLevel.id}
          hints={currentLevel.hints}
          hintsRevealed={hintsRevealed}
          onRevealNext={() => setHintsRevealed((h) => Math.min(3, h + 1))}
          onPlaySound={() => playSound('hint', progress.muted)}
        />
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { getAutocompleteSuggestions } from '../git/engine';
import type { RepoState, TerminalEntry } from '../types/git';

interface CommandTerminalProps {
  repoState: RepoState;
  entries: TerminalEntry[];
  onRunCommand: (cmd: string) => void;
  disabled?: boolean;
}

export function CommandTerminal({
  repoState,
  entries,
  onRunCommand,
  disabled = false,
}: CommandTerminalProps) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [suggestion, setSuggestion] = useState<string>('');
  const logEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [entries]);

  useEffect(() => {
    if (!input.trim()) {
      setSuggestion('');
      return;
    }
    const matches = getAutocompleteSuggestions(input, repoState);
    const first = matches.find((m) => m !== input && m.toLowerCase().startsWith(input.toLowerCase()));
    setSuggestion(first || '');
  }, [input, repoState]);

  function submit(cmdText: string) {
    const clean = cmdText.trim();
    if (!clean) return;
    setHistory((prev) => [clean, ...prev.filter((h) => h !== clean)].slice(0, 40));
    setHistoryIdx(-1);
    setInput('');
    setSuggestion('');
    onRunCommand(clean);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit(input);
    } else if (e.key === 'Tab') {
      if (suggestion) {
        e.preventDefault();
        setInput(suggestion);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(history[next]);
      }
    }
  }

  const headLabel =
    repoState.head.type === 'branch' ? repoState.head.ref : `detached:${repoState.commits[repoState.head.ref]?.label ?? '?'}`;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#5B83A1] bg-[#0F1A24] text-[#EAF3FA] shadow-sm">
      {/* Command output log */}
      <div
        className="h-36 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed"
        onClick={() => inputRef.current?.focus()}
      >
        {entries.length === 0 ? (
          <p className="text-[#99B2C6]">
            Cast a Git command below (try <span className="text-[#F0F7FC]">git commit</span> or{' '}
            <span className="text-[#F0F7FC]">git help</span>). Press{' '}
            <span className="text-[#F0F7FC]">Tab</span> to autocomplete.
          </p>
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry) => (
              <div key={entry.id} className="space-y-0.5">
                <div className="flex items-center gap-2 text-[#F0F7FC]">
                  <span className="select-none text-[#F0BD47]">$</span>
                  <span>{entry.input}</span>
                </div>
                {entry.output && (
                  <div
                    className={`flex items-start gap-2 pl-4 whitespace-pre-wrap ${
                      entry.ok ? 'text-[#C8DBE8]' : 'text-rose-300'
                    }`}
                  >
                    {entry.ok ? (
                      entry.kind !== 'info' && entry.kind !== 'system' ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />
                      ) : null
                    ) : (
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
                    )}
                    <span>{entry.output}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div ref={logEndRef} />
      </div>

      {/* Prompt input row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
        className="flex items-center gap-2.5 border-t border-[#223647] bg-[#0B141D] px-4 py-3"
      >
        <span className="whitespace-nowrap shrink-0 font-mono text-xs text-[#99B2C6]">
          <span className="text-sky-300">{headLabel}</span>
          <span className="ml-1.5 text-[#F0BD47]">$</span>
        </span>
        <div className="relative flex-1 min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="git commit"
            aria-label="Git command input"
            className="w-full bg-transparent font-mono text-sm text-[#F4F9FD] placeholder:text-[#5F7A8F] focus:outline-none"
          />
          {suggestion && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 flex items-center font-mono text-sm text-[#516C81]"
            >
              <span className="invisible">{input}</span>
              <span>{suggestion.slice(input.length)}</span>
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={!input.trim() || disabled}
          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#C8931E] px-3 py-1.5 text-xs font-bold text-[#14110A] transition-colors duration-150 hover:bg-[#DAA42A] disabled:cursor-not-allowed disabled:bg-[#1B2C3B] disabled:text-[#668096] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAB308]"
        >
          <span>Run</span>
          <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

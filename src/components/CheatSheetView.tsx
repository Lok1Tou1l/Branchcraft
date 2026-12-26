import { ArrowRight } from 'lucide-react';
import { CHEAT_SHEET_ENTRIES } from '../git/levels';
import type { RepoState } from '../types/git';
import { CommitGraph } from './CommitGraph';

interface CheatSheetViewProps {
  onTryInSandbox: (initialState: RepoState, command: string) => void;
}

export function CheatSheetView({ onTryInSandbox }: CheatSheetViewProps) {
  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#C2D4E4] pb-8">
        <h1
          className="font-display text-3xl font-bold tracking-wide text-[#152431] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          Tome of Git Runes
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A6073] sm:text-base">
          Compare the commit graph before and after each sacred command. Open any example in the Sandbox to practice freely.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        {CHEAT_SHEET_ENTRIES.map((entry, idx) => {
          const templeNum = (idx % 4) + 1;
          return (
          <article
            key={entry.command}
            className="flex flex-col overflow-hidden rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 backdrop-blur-sm"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#D5E2EE] px-6 py-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#152431]">{entry.title}</h2>
                <p className="mt-1 text-sm text-[#4A6073]">{entry.description}</p>
              </div>
              <button
                type="button"
                onClick={() => onTryInSandbox(entry.before, entry.example)}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-lg border border-[#9EB7CE] bg-[#F8FBFE] px-3 py-1.5 text-xs font-semibold text-[#32495C] transition-colors hover:border-[#1B5E6B] hover:bg-[#E7F3F5] hover:text-[#1B5E6B]"
              >
                Try in Sandbox
              </button>
            </div>

            {/* Before -> After mini graphs */}
            <div className="grid grid-cols-1 items-center gap-3 p-5 sm:grid-cols-[1fr_auto_1fr]">
              <div className="overflow-hidden rounded-lg border border-[#C2D4E4]">
                <div className="border-b border-[#D5E2EE] bg-[#E4EDF5] px-3 py-1 text-xs font-medium text-[#4A6073]">
                  Before
                </div>
                <CommitGraph state={entry.before} templeNumber={templeNum} mini interactive={false} />
              </div>
              <ArrowRight className="mx-auto h-4 w-4 text-[#6B8AA6] rotate-90 sm:rotate-0" aria-hidden="true" />
              <div className="overflow-hidden rounded-lg border border-[#C2D4E4]">
                <div className="border-b border-[#D5E2EE] bg-[#E4EDF5] px-3 py-1 text-xs font-medium text-[#4A6073]">
                  After
                </div>
                <CommitGraph state={entry.after} templeNumber={templeNum} mini interactive={false} />
              </div>
            </div>

            <div className="mt-auto border-t border-[#D5E2EE] bg-[#EDF4FA] px-6 py-3">
              <code className="font-mono text-xs text-[#152431]">$ {entry.example}</code>
            </div>
          </article>
          );
        })}
      </div>

      {/* Relative refs quick guide */}
      <section className="mt-12 rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 p-6 backdrop-blur-sm sm:p-8">
        <h2 className="font-display text-xl font-bold text-[#152431]">Relative Reference Shortcuts</h2>
        <p className="mt-1 text-sm text-[#4A6073]">
          Combine these modifiers with <code className="font-mono text-[#152431]">HEAD</code>, any branch name, or a commit label to navigate precisely.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3 border-t border-[#D5E2EE] pt-6">
          <div>
            <code className="font-mono text-sm font-semibold text-[#1B5E6B]">HEAD~2</code>
            <p className="mt-1 text-sm text-[#4A6073]">
              Walk backward two first-parent commits from <code className="font-mono text-xs text-[#152431]">HEAD</code>.
            </p>
          </div>
          <div>
            <code className="font-mono text-sm font-semibold text-[#1B5E6B]">main^2</code>
            <p className="mt-1 text-sm text-[#4A6073]">
              Follow the second parent of a merge commit (the branch that was merged in).
            </p>
          </div>
          <div>
            <code className="font-mono text-sm font-semibold text-[#1B5E6B]">main~1^2</code>
            <p className="mt-1 text-sm text-[#4A6073]">
              Chain operators left to right: step back one commit, then follow its second parent.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

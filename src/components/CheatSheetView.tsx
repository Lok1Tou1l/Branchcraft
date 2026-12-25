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
      <div className="border-b border-[#D8CCB0] pb-8">
        <h1
          className="font-display text-3xl font-bold tracking-wide text-[#18211C] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          Tome of Git Runes
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4F5A52] sm:text-base">
          Compare the commit graph before and after each sacred command. Open any example in the Sandbox to practice freely.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        {CHEAT_SHEET_ENTRIES.map((entry, idx) => {
          const templeNum = (idx % 4) + 1;
          return (
          <article
            key={entry.command}
            className="flex flex-col overflow-hidden rounded-xl border border-[#D8CCB0] bg-[#FCF9F2]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5DCC5] px-6 py-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#18211C]">{entry.title}</h2>
                <p className="mt-1 text-sm text-[#4F5A52]">{entry.description}</p>
              </div>
              <button
                type="button"
                onClick={() => onTryInSandbox(entry.before, entry.example)}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-lg border border-[#C9B88E] bg-white px-3 py-1.5 text-xs font-semibold text-[#3C4740] transition-colors hover:border-[#1E6B47] hover:bg-[#ECF5F0] hover:text-[#1E6B47]"
              >
                Try in Sandbox
              </button>
            </div>

            {/* Before -> After mini graphs */}
            <div className="grid grid-cols-1 items-center gap-3 p-5 sm:grid-cols-[1fr_auto_1fr]">
              <div className="overflow-hidden rounded-lg border border-[#D8CCB0]">
                <div className="border-b border-[#E5DCC5] bg-[#F2ECDC] px-3 py-1 text-xs font-medium text-[#556058]">
                  Before
                </div>
                <CommitGraph state={entry.before} templeNumber={templeNum} mini interactive={false} />
              </div>
              <ArrowRight className="mx-auto h-4 w-4 text-[#8C7B52] rotate-90 sm:rotate-0" aria-hidden="true" />
              <div className="overflow-hidden rounded-lg border border-[#D8CCB0]">
                <div className="border-b border-[#E5DCC5] bg-[#F2ECDC] px-3 py-1 text-xs font-medium text-[#556058]">
                  After
                </div>
                <CommitGraph state={entry.after} templeNumber={templeNum} mini interactive={false} />
              </div>
            </div>

            <div className="mt-auto border-t border-[#E5DCC5] bg-[#F4EFE2] px-6 py-3">
              <code className="font-mono text-xs text-[#18211C]">$ {entry.example}</code>
            </div>
          </article>
          );
        })}
      </div>

      {/* Relative refs quick guide */}
      <section className="mt-12 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-slate-900">Relative Reference Shortcuts</h2>
        <p className="mt-1 text-sm text-slate-600">
          Combine these modifiers with <code className="font-mono text-slate-800">HEAD</code>, any branch name, or a commit label to navigate precisely.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3 border-t border-slate-100 pt-6">
          <div>
            <code className="font-mono text-sm font-semibold text-blue-700">HEAD~2</code>
            <p className="mt-1 text-sm text-slate-600">
              Walk backward two first-parent commits from <code className="font-mono text-xs">HEAD</code>.
            </p>
          </div>
          <div>
            <code className="font-mono text-sm font-semibold text-blue-700">main^2</code>
            <p className="mt-1 text-sm text-slate-600">
              Follow the second parent of a merge commit (the branch that was merged in).
            </p>
          </div>
          <div>
            <code className="font-mono text-sm font-semibold text-blue-700">main~1^2</code>
            <p className="mt-1 text-sm text-slate-600">
              Chain operators left to right: step back one commit, then follow its second parent.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

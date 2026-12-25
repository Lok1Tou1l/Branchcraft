import { GDG_LOGO_SRC } from '../git/temples';
import type { AppView } from './TopBar';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onShowSplash: () => void;
}

export function Footer({ onNavigate, onShowSplash }: FooterProps) {
  return (
    <footer className="mt-10 border-t border-[#D8CCB0] bg-[#FBF8F0]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-6 px-4 py-6 sm:px-6 md:flex-row lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
          <img
            src="/assets/github-workshop-logo.svg"
            alt="GitHub Workshop"
            className="h-7 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-[#D8CCB0]" />
          <img
            src="/assets/winter-workshops-logo.svg"
            alt="Winter Workshops"
            className="h-7 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-[#D8CCB0]" />
          <img
            src={GDG_LOGO_SRC}
            alt="Google Developer Group On Campus USTOMB"
            className="h-8 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#556058]">
          <span className="font-semibold text-[#18211C]">
            The Legend of Zelda: A Link Between Branches — a game by Lokman touil
          </span>
          <span aria-hidden="true" className="text-[#C7B997]">·</span>
          <button
            type="button"
            onClick={onShowSplash}
            className="cursor-pointer whitespace-nowrap hover:text-[#18211C] hover:underline"
          >
            Splash Screen
          </button>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="cursor-pointer whitespace-nowrap hover:text-[#18211C] hover:underline"
          >
            Leaderboard
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cheatsheet')}
            className="cursor-pointer whitespace-nowrap hover:text-[#18211C] hover:underline"
          >
            Cheat Sheet
          </button>
        </div>
      </div>
    </footer>
  );
}

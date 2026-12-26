import { GDG_LOGO_SRC } from '../git/temples';
import type { AppView } from './TopBar';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onShowSplash: () => void;
}

export function Footer({ onNavigate, onShowSplash }: FooterProps) {
  return (
    <footer className="relative z-20 mt-10 border-t border-[#C2D4E4] bg-[#F4F8FC]/90 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-6 px-4 py-6 sm:px-6 md:flex-row lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
          <img
            src="/assets/github-workshop-logo.svg"
            alt="GitHub Workshop"
            className="h-7 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-[#C2D4E4]" />
          <img
            src="/assets/winter-workshops-logo.svg"
            alt="Winter Workshops"
            className="h-7 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-[#C2D4E4]" />
          <img
            src={GDG_LOGO_SRC}
            alt="Google Developer Group On Campus USTOMB"
            className="h-8 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#4A6073]">
          <span className="font-semibold text-[#152431]">
            The Legend of Zelda: A Link Between Branches — a game by Lokman touil
          </span>
          <span aria-hidden="true" className="text-[#9EB7CE]">·</span>
          <button
            type="button"
            onClick={onShowSplash}
            className="cursor-pointer whitespace-nowrap hover:text-[#152431] hover:underline"
          >
            Splash Screen
          </button>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="cursor-pointer whitespace-nowrap hover:text-[#152431] hover:underline"
          >
            Leaderboard
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cheatsheet')}
            className="cursor-pointer whitespace-nowrap hover:text-[#152431] hover:underline"
          >
            Cheat Sheet
          </button>
        </div>
      </div>
    </footer>
  );
}

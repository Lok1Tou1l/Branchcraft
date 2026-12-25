export interface TempleTheme {
  chapterNumber: number;
  name: string;
  subtitle: string;
  relicName: string;
  color: string;
  surfaceTint: string;
  borderTint: string;
  bannerGradient: string;
  logoSrc: string;
  logoAlt: string;
  musicSrc: string;
}

export const GITHUB_WORKSHOP_ICON_SRC = '/assets/github-workshop-icon.svg';
export const WINTER_WORKSHOP_ICON_SRC = '/assets/winter-workshops-icon.svg';
export const GITHUB_WORKSHOP_LOGO_DARK_SRC = '/assets/github-workshop-logo-on-dark.svg';
export const WINTER_WORKSHOP_LOGO_WHITE_SRC = '/assets/winter-workshops-logo-white.svg';
export const GDG_LOGO_SRC = '/assets/GDG_Logo_Horizontal.svg';

export const GREAT_FAIRY_FOUNTAIN_SRC =
  '/assets/aistudio/Great_Fairy_Fountain__Full_Version____The_Legend_of_Zelda_Ocarina_of_Time_OST_03ba3c9d.mp3';
export const SECRET_SOUND_SRC =
  '/assets/aistudio/The_Legend_of_Zelda_Ocarina_of_Time_-_Secret_Sound_a0192c90.mp3';
export const NAVI_HINT_SOUND_SRC =
  '/assets/aistudio/_ZELDA__NAVI_-_HEY_LISTEN___Sound_Effect__Free_Ringtones_Download__fbfa2b8d.mp3';

export const TEMPLES: Record<number, TempleTheme> = {
  1: {
    chapterNumber: 1,
    name: 'Forest Temple',
    subtitle: 'Foundations of branching & merging',
    relicName: 'Triforce of Courage',
    color: '#1E6B47',
    surfaceTint: '#ECF5F0',
    borderTint: '#B9DAC9',
    bannerGradient: 'from-[#10291D] via-[#1B5138] to-[#133526]',
    logoSrc: GITHUB_WORKSHOP_LOGO_DARK_SRC,
    logoAlt: 'GitHub Workshop',
    musicSrc: '/assets/aistudio/Kokiri_Forest_-_The_Legend_of_Zelda_Ocarina_Of_Time_0cbde7e1.mp3',
  },
  2: {
    chapterNumber: 2,
    name: 'Fire Temple',
    subtitle: 'Reforging & moving history',
    relicName: 'Triforce of Power',
    color: '#B83A1E',
    surfaceTint: '#FBF0EC',
    borderTint: '#E9C2B6',
    bannerGradient: 'from-[#2A1008] via-[#7A2714] to-[#3B170D]',
    logoSrc: WINTER_WORKSHOP_LOGO_WHITE_SRC,
    logoAlt: 'Winter Workshops',
    musicSrc: '/assets/aistudio/Fire_Temple_-_The_Legend_of_Zelda_Ocarina_of_Time_OST_93fa422a.mp3',
  },
  3: {
    chapterNumber: 3,
    name: 'Water Temple',
    subtitle: 'Precision resets, reverts & cherry-picks',
    relicName: 'Triforce of Wisdom',
    color: '#1B5E8C',
    surfaceTint: '#EEF5FA',
    borderTint: '#BDD6E8',
    bannerGradient: 'from-[#0B2235] via-[#19527A] to-[#103048]',
    logoSrc: GITHUB_WORKSHOP_LOGO_DARK_SRC,
    logoAlt: 'GitHub Workshop',
    musicSrc: '/assets/aistudio/Water_Temple_-_The_Legend_of_Zelda_Ocarina_of_Time_OST_5ae55a3b.mp3',
  },
  4: {
    chapterNumber: 4,
    name: 'Temple of Time',
    subtitle: 'Tags, merges & stacked releases',
    relicName: 'Master Seal of Time',
    color: '#514182',
    surfaceTint: '#F2EFF9',
    borderTint: '#CFC7E6',
    bannerGradient: 'from-[#18132B] via-[#3F316A] to-[#231B3E]',
    logoSrc: WINTER_WORKSHOP_LOGO_WHITE_SRC,
    logoAlt: 'Winter Workshops',
    musicSrc: '/assets/aistudio/Temple_of_Time_-_The_Legend_of_Zelda_Ocarina_of_Time_OST_426af623.mp3',
  },
};

export function getTemple(chapterNumber: number): TempleTheme {
  return TEMPLES[chapterNumber] || TEMPLES[1];
}

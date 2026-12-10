// Pre-quantized 32x32 pixel-art portrait derived from Tarun's GitHub avatar.
// Only this abstract pixel matrix is bundled; no raw photograph is shipped or fetched by the browser.

export type PortraitThemeId = 'pinkInk' | 'neuralBlue' | 'neonMint';

export interface PortraitPaletteConfig {
  id: PortraitThemeId;
  label: string;
  sparkPrimary: string;
  sparkSecondary: string;
  colors: Record<string, string>;
}

export const PORTRAIT_THEMES: Record<PortraitThemeId, PortraitPaletteConfig> = {
  pinkInk: {
    id: 'pinkInk',
    label: 'Pink & Ink',
    sparkPrimary: '#F3ACF0',
    sparkSecondary: '#2370E8',
    colors: {
      K: '#0A0A0A', // Jet Ink
      B: '#B82E96', // Deep Sodium Rose
      R: '#D873B3', // Mid Rose
      L: '#F3ACF0', // Sodium Pink
      S: '#FCE7FB', // Soft Pink Highlight
      P: '#FFFFFF', // Crisp Paper
    },
  },
  neuralBlue: {
    id: 'neuralBlue',
    label: 'Neural Blue',
    sparkPrimary: '#2370E8',
    sparkSecondary: '#F3ACF0',
    colors: {
      K: '#0A0A0A', // Jet Ink
      B: '#2370E8', // AI Cobalt Blue
      R: '#149E6B', // Data Science Mint
      L: '#7C5CE6', // Neural Violet
      S: '#DBEAFE', // Soft Sky Blue
      P: '#FFFFFF', // Crisp Paper
    },
  },
  neonMint: {
    id: 'neonMint',
    label: 'Neon Mint',
    sparkPrimary: '#22C98A',
    sparkSecondary: '#F3ACF0',
    colors: {
      K: '#0A0A0A', // Jet Ink
      B: '#149E6B', // Deep Neural Mint
      R: '#7C5CE6', // GenAI Violet
      L: '#22C98A', // Bright Mint
      S: '#F3ACF0', // Sodium Pink Glow
      P: '#FFFFFF', // Crisp Paper
    },
  },
};

export const PORTRAIT_PALETTE: Record<string, string> = PORTRAIT_THEMES.pinkInk.colors;

export const TARUN_PIXEL_PORTRAIT: readonly string[] = [
  "SLSSSSSPSPSPSPSSSSSSSSSSSSSSSSSS",
  "SLSSSSPSPSPPSSSPPSPPPPPPPPPPPPPS",
  "SSSSSSSPSPSRBKKBRBBRLPSPSPSPPPSS",
  "SLSSSSPSPPRKKKKKKKKKKRPPPPPPPPPS",
  "LLSSSSSSPRKKKKKKKKKKKKLPSPSPSPPS",
  "SLSSSSPPSKKKKKKKKKKKKKBPPPPPPPPS",
  "SLSSSSSPBKKKKKKKKKKKKKKLPPSPPPSS",
  "SLSSSSPSKKKKKBBKKBBKKKKKPPPPPPPS",
  "LLSSSSPRKKKKBLLLRLRBKKKKLPSPSPPS",
  "SLSSSSPRKKKBLLSSSSSRBKKKRPPPPPPS",
  "LSSSSSSLKKKRLSSSSSLLBKKKRPSPPPPS",
  "SLSSSSPSKKBRLSSSPSSLRBKKLPPPPPPS",
  "LLSSSSSPBKBRRLSSSSLLBBKKSPPPSPPS",
  "LLSSSSPSBKRBBBRLLRBBBRKRPPPPPPPS",
  "LSSSSSSSBBRRRRRLLRRRRRBLSPPPPPPS",
  "LSSSSSPSRBLLSSLLSLSSSLRLPPPPPPPS",
  "LSSSSSSPRBLSSSLSLLSPSLRLPPPPPPPS",
  "LLSSSSPPSRLLSSSSSLSSSLLSPPPPPPPS",
  "LSSSSSSSSSRLLSLLLLLSLLSPPPPPPPPS",
  "LSSSSSPSPPLRLLRRLRLRRSPPPPPPPPPS",
  "LSSSSSSPSPLRRRRLLRBRRSPPPPPPPPPS",
  "LSSSSSPSPSSRRRLLLRRRRPPPPPPPPPPS",
  "RSSSSSSSSPSRBRRLRRRBRPPPPPPPPPPS",
  "LSSSSSPSPPPRRBRRRBBBRPPPPPPPPPPS",
  "RSSSSSSPPSRRRBKKKKBRRPPPPPPPPPPS",
  "LSSSSSPSLBBRLRRRRRRRRRPPPPPPPPPS",
  "RSSSSPRKKKBRLLLLLLLLRBKLSPPPPPPS",
  "LSSSLBKKKKRLLLLLLLLLLBKKBLPPPPPS",
  "RSRBKKKKKKBLLLLLLLLLLBKKKKRSPPPS",
  "RBKKKKKKKKKRSLLLLLLSRKKKKKKKRSPS",
  "KKKKKKKKKKKKRLLLLLLRKKKKKKKKKBRS",
  "KKKKKKKKKKKKKBLLSLBKKKKKKKKKBKKB"
];

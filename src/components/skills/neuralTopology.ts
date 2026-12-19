export type TierFilter = 'all' | 'primary' | 'foundation' | 'supporting';
export type StratumId = 'foundation' | 'primary' | 'supporting';

export interface DomainNeuralMeta {
  id: string;
  shortLabel: string;
  simTitle: string;
  simHint: string;
  stratum: StratumId;
  /** Normalized coordinates on desktop cortex canvas [0..1] */
  x: number;
  y: number;
  /** Primary luminous accent hex */
  color: string;
  /** Secondary harmonic highlight hex */
  glowColor: string;
  /** Hub visual prominence scale */
  radius: number;
  /** Short 1-line role inside the cortical flow */
  roleTag: string;
}

export interface SynapticEdge {
  from: string;
  to: string;
  weight: number;
  curveBias: number;
}

/**
 * 3-Strata Directed Cortical Topology:
 *   Left (Foundation) -> Center Core (Primary) -> Right (Applied / Supporting)
 * Visually communicates how mathematics & optimization power ML/GenAI and deployed systems.
 */
export const DOMAIN_NEURAL_META: Record<string, DomainNeuralMeta> = {
  'math-stats': {
    id: 'math-stats',
    shortLabel: 'Math & Stats',
    simTitle: 'Eigenvalue Matrix Warp',
    simHint: 'Switch presets to watch eigenvectors hold their span',
    stratum: 'foundation',
    x: 0.145,
    y: 0.30,
    color: '#FB7185',
    glowColor: '#FDA4AF',
    radius: 34,
    roleTag: 'Foundations',
  },
  optimization: {
    id: 'optimization',
    shortLabel: 'Optimization',
    simTitle: 'Gradient Descent Race',
    simHint: 'Click anywhere on the landscape to drop a new start point',
    stratum: 'foundation',
    x: 0.145,
    y: 0.69,
    color: '#2DD4BF',
    glowColor: '#99F6E4',
    radius: 33,
    roleTag: 'Solvers',
  },
  'ai-ml': {
    id: 'ai-ml',
    shortLabel: 'AI & ML',
    simTitle: 'Decision Boundary Lab',
    simHint: 'Click to drop samples — right-click or toggle class',
    stratum: 'primary',
    x: 0.45,
    y: 0.22,
    color: '#FF8AD2',
    glowColor: '#FBCFE8',
    radius: 40,
    roleTag: 'Core Modeling',
  },
  'deep-learning': {
    id: 'deep-learning',
    shortLabel: 'Deep Learning',
    simTitle: 'Forward / Backprop Net',
    simHint: 'Hover or click any neuron to fire activation & gradient waves',
    stratum: 'primary',
    x: 0.56,
    y: 0.42,
    color: '#60A5FA',
    glowColor: '#BFDBFE',
    radius: 41,
    roleTag: 'Neural Cores',
  },
  'genai-nlp': {
    id: 'genai-nlp',
    shortLabel: 'GenAI & NLP',
    simTitle: 'Self-Attention & RRF Fusion',
    simHint: 'Hover tokens to inspect live attention head arcs',
    stratum: 'primary',
    x: 0.435,
    y: 0.60,
    color: '#A78BFA',
    glowColor: '#DDD6FE',
    radius: 40,
    roleTag: 'Language & RAG',
  },
  'data-science': {
    id: 'data-science',
    shortLabel: 'Data Science',
    simTitle: 'KDE & Outlier Lab',
    simHint: 'Adjust spread and shift to inspect ±3σ anomaly tails',
    stratum: 'primary',
    x: 0.555,
    y: 0.77,
    color: '#34D399',
    glowColor: '#A7F3D0',
    radius: 38,
    roleTag: 'Statistical EDA',
  },
  'computer-vision': {
    id: 'computer-vision',
    shortLabel: 'Computer Vision',
    simTitle: 'Conv Kernel & Grad-CAM',
    simHint: 'Move pointer across the frame to steer the attention lens',
    stratum: 'supporting',
    x: 0.855,
    y: 0.34,
    color: '#38BDF8',
    glowColor: '#BAE6FD',
    radius: 34,
    roleTag: 'Perception',
  },
  'ai-infra': {
    id: 'ai-infra',
    shortLabel: 'AI Engineering',
    simTitle: 'Inference & Cache Flow',
    simHint: 'Toggle burst traffic or cache mode to trace live hops',
    stratum: 'supporting',
    x: 0.855,
    y: 0.68,
    color: '#F5C76B',
    glowColor: '#FDE68A',
    radius: 34,
    roleTag: 'Serving Stack',
  },
};

export const DOMAIN_ORDER = [
  'math-stats',
  'optimization',
  'ai-ml',
  'deep-learning',
  'genai-nlp',
  'data-science',
  'computer-vision',
  'ai-infra',
] as const;

export const SYNAPTIC_EDGES: SynapticEdge[] = [
  // Foundation -> Primary
  { from: 'math-stats', to: 'ai-ml', weight: 1.0, curveBias: -0.22 },
  { from: 'math-stats', to: 'deep-learning', weight: 0.9, curveBias: -0.06 },
  { from: 'math-stats', to: 'data-science', weight: 0.85, curveBias: 0.2 },
  { from: 'optimization', to: 'ai-ml', weight: 0.72, curveBias: -0.22 },
  { from: 'optimization', to: 'deep-learning', weight: 1.0, curveBias: -0.1 },
  { from: 'optimization', to: 'genai-nlp', weight: 0.78, curveBias: 0.08 },
  { from: 'optimization', to: 'data-science', weight: 0.72, curveBias: 0.22 },

  // Intra-stratum synergy
  { from: 'math-stats', to: 'optimization', weight: 0.65, curveBias: -0.22 },
  { from: 'ai-ml', to: 'deep-learning', weight: 0.9, curveBias: -0.18 },
  { from: 'ai-ml', to: 'data-science', weight: 0.62, curveBias: -0.16 },
  { from: 'deep-learning', to: 'genai-nlp', weight: 0.95, curveBias: 0.14 },
  { from: 'genai-nlp', to: 'data-science', weight: 0.58, curveBias: -0.12 },

  // Primary -> Supporting
  { from: 'deep-learning', to: 'computer-vision', weight: 1.0, curveBias: -0.18 },
  { from: 'ai-ml', to: 'computer-vision', weight: 0.68, curveBias: -0.24 },
  { from: 'ai-ml', to: 'ai-infra', weight: 0.74, curveBias: 0.16 },
  { from: 'deep-learning', to: 'ai-infra', weight: 0.84, curveBias: 0.08 },
  { from: 'genai-nlp', to: 'ai-infra', weight: 1.0, curveBias: 0.14 },
  { from: 'data-science', to: 'ai-infra', weight: 0.88, curveBias: 0.18 },
  { from: 'computer-vision', to: 'ai-infra', weight: 0.62, curveBias: 0.22 },
];

export function getConnectedDomainIds(domainId: string): Set<string> {
  const neighbors = new Set<string>();
  for (const edge of SYNAPTIC_EDGES) {
    if (edge.from === domainId) neighbors.add(edge.to);
    if (edge.to === domainId) neighbors.add(edge.from);
  }
  return neighbors;
}

/** Crisp 10x10 pixel emblems preserving the portfolio's signature craft motif */
export const PIXEL_DOMAIN_EMBLEMS: Record<string, string[]> = {
  'ai-ml': [
    '..........',
    '......KK..',
    '.....KAAK.',
    '.KK...KK..',
    'KSSK.S....',
    'KSSKS.S...',
    '.KK....KK.',
    '......KAAK',
    '.......KK.',
    '..........',
  ],
  'deep-learning': [
    '..........',
    '.KK....KK.',
    'KSSK..KAAK',
    '.KK.KK.KK.',
    '...KAAK...',
    '.KK.KK.KK.',
    'KAAK..KSSK',
    '.KK....KK.',
    '..........',
    '..........',
  ],
  'genai-nlp': [
    '..........',
    '.KKKKKK...',
    'KSSSSSSK..',
    'KSK..KSK..',
    '.KKKKKKK..',
    '...KAAAAK.',
    '...KAKKAK.',
    '...KKKKKK.',
    '.....KK...',
    '..........',
  ],
  'data-science': [
    '..........',
    '.......KK.',
    '.......AA.',
    '....KK.AA.',
    '....SS.AA.',
    '.KK.SS.AA.',
    '.AA.SS.AA.',
    '.AA.SS.AA.',
    'KKKKKKKKKK',
    '..........',
  ],
  'math-stats': [
    '..........',
    '....KK....',
    '...KSSK...',
    '..KAAAAK..',
    '..KA..AK..',
    '.KA....AK.',
    'KA......AK',
    'KKKKKKKKKK',
    '..........',
    '..........',
  ],
  optimization: [
    '..........',
    'K........K',
    'KA......AK',
    '.KA....AK.',
    '..KA..AK..',
    '...KSSK...',
    '....KK....',
    '...KAAK...',
    '....KK....',
    '..........',
  ],
  'computer-vision': [
    '..........',
    '..KKKKKK..',
    '.KSSSSSSK.',
    'KS..KK..SK',
    'KS.KAAK.SK',
    'KS..KK..SK',
    '.KSSSSSSK.',
    '..KKKKKK..',
    '..........',
    '..........',
  ],
  'ai-infra': [
    '..........',
    '.KKKKKKKK.',
    '.KS.AAAAK.',
    '.KKKKKKKK.',
    '....KK....',
    '.KKKKKKKK.',
    '.KA.SSSSK.',
    '.KKKKKKKK.',
    '..........',
    '..........',
  ],
};

import boardSakuraImg from '../assets/images/board_scenery_sakura_1796972362401.jpg';
import boardBambooImg from '../assets/images/board_scenery_bamboo_1796972359949.jpg';
import boardFujiImg from '../assets/images/board_scenery_fuji_1796972361481.jpg';
import boardPagodaImg from '../assets/images/board_scenery_pagoda_1796972361516.jpg';
import senseiStudioPortrait from '../assets/images/sensei_clean_portrait_1796842402329.webp';

export interface MountainWoodenBoard {
  id: string;
  order: number;
  side: 'left' | 'right';
  /** Normalized progress center along the uphill mountain path (0.0 -> 1.0) */
  at: number;
  imageSrc: string;
  imageAlt: string;
  isPortrait?: boolean;
  stampKanji: string;
  kicker: string;
  title: string;
  japaneseSubtitle: string;
  fact: string;
  isFinalPortfolioBoard?: boolean;
}

/**
 * Five alternating Japanese wooden shrine signboards along the uphill mountain trail:
 * Right (#1) -> Left (#2) -> Right (#3) -> Left (#4) -> Right (#5 Final Portfolio Board)
 * (2 boards on the left, 2 fact boards on the right, plus the 5th portfolio welcome board on the right).
 */
export const MOUNTAIN_WOODEN_BOARDS: MountainWoodenBoard[] = [
  {
    id: 'board-1-rag',
    order: 1,
    side: 'right',
    at: 0.14,
    imageSrc: boardSakuraImg,
    imageAlt: 'Hand-painted Kyoto cherry blossom mountain path with glowing stone lantern',
    stampKanji: '知',
    kicker: 'AI Craft · Station 01',
    title: 'Grounded Hybrid RAG',
    japaneseSubtitle: '正確で信頼できるAI検索',
    fact: 'Blending dense vector embeddings with BM25 lexical recall keeps LLM answers cited, fast, and hallucination-free.',
  },
  {
    id: 'board-2-tarun',
    order: 2,
    side: 'left',
    at: 0.31,
    imageSrc: boardBambooImg,
    imageAlt: 'Hand-painted Arashiyama bamboo grove and sunlit wooden Kyoto teahouse',
    stampKanji: '匠',
    kicker: 'About Tarun · Station 02',
    title: 'Math Meets Production AI',
    japaneseSubtitle: '数学とAI工学の融合',
    fact: 'B.Tech CS (Data Science) engineer at IPS Academy Indore (8.3 CGPA) crafting unit-tested Python & FastAPI systems.',
  },
  {
    id: 'board-3-predictive',
    order: 3,
    side: 'right',
    at: 0.49,
    imageSrc: boardFujiImg,
    imageAlt: 'Hand-painted Mount Fuji sunrise with cherry blossom hillside train',
    stampKanji: '予',
    kicker: 'Data Science · Station 03',
    title: 'Predictive Time-Series',
    japaneseSubtitle: '未来を予測する機械学習',
    fact: 'Ensemble ML & deep learning models forecast jet-engine Remaining Useful Life and catch anomalies before failure.',
  },
  {
    id: 'board-4-japanese',
    order: 4,
    side: 'left',
    at: 0.67,
    imageSrc: boardPagodaImg,
    imageAlt: 'Hand-painted moonlit Kyoto wooden pagoda reflected in firefly koi pond',
    stampKanji: '学',
    kicker: 'Consistency · Station 04',
    title: '1100+ Days of Japanese',
    japaneseSubtitle: '毎日の継続と探求心',
    fact: 'Alongside convex optimization & explainable vision models, Tarun has kept a 1100+ day streak learning Japanese.',
  },
  {
    id: 'board-5-portfolio',
    order: 5,
    side: 'right',
    at: 0.84,
    imageSrc: senseiStudioPortrait,
    imageAlt: 'Studio portrait of Tarun Singh framed on a Kyoto cedar wooden shrine board',
    isPortrait: true,
    stampKanji: '櫻',
    kicker: 'Summit Gate · Station 05',
    title: "Tarun's Portfolio",
    japaneseSubtitle: 'タルンのポートフォリオ',
    fact: 'Welcome to the mountain-top Torii Gate — step through to explore flagship AI systems, Sensei-AI, and resume.',
    isFinalPortfolioBoard: true,
  },
];

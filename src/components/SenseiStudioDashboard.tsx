import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { BotConfig } from '../types/profile';
import type { SoundLevel } from '../utils/chiptuneAudio';

export interface StudioChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

type StudioTab = 'chat' | 'topics' | 'controls';

interface WindowPrefs {
  x: number | null;
  y: number | null;
  expanded: boolean;
}

interface SenseiStudioDashboardProps {
  config: BotConfig;
  messages: StudioChatMessage[];
  input: string;
  onInputChange: (val: string) => void;
  isLoading: boolean;
  streamingId: string | null;
  errorMsg: string;
  lastFailedPrompt: string | null;
  soundLevel: SoundLevel;
  roamingEnabled: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onSendMessage: (prompt: string) => void;
  onAbortStream: () => void;
  onResetChat: () => void;
  onSelectSoundLevel: (level: SoundLevel) => void;
  onTestSound: () => void;
  onToggleRoaming: () => void;
  onClose: () => void;
  onBoop: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onAvatarHover: () => void;
  renderSprite: (frame: 'happy' | 'walkA' | 'idle', size: number) => React.ReactNode;
}

const WINDOW_PREFS_KEY = 'sensei_studio_window_v1';

const SOUND_LEVELS: { id: SoundLevel; label: string }[] = [
  { id: 'mute', label: 'Mute' },
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Med' },
  { id: 'high', label: 'High' },
];

interface TopicItem {
  id: string;
  category: string;
  title: string;
  prompt: string;
}

const CURATED_TOPICS: TopicItem[] = [
  {
    id: 'tyrion',
    category: 'Flagship AI',
    title: 'TYRION-2.0 Architecture',
    prompt: "Walk me through TYRION-2.0 and Tarun's flagship AI projects.",
  },
  {
    id: 'turbofan',
    category: 'Flagship AI',
    title: 'Turbofan RUL Predictor',
    prompt: 'How did Tarun build the Turbofan RUL predictive maintenance system and evaluate it?',
  },
  {
    id: 'hybrid-rag',
    category: 'Flagship AI',
    title: 'Hybrid RAG Pipeline',
    prompt: 'Explain hybrid RAG retrieval and reranking as used in Tarun’s projects.',
  },
  {
    id: 'alphainfo',
    category: 'Internships & Impact',
    title: 'AlphaInfo Lab Work',
    prompt: 'What did Tarun build during his time at AlphaInfo Lab?',
  },
  {
    id: 'alfido',
    category: 'Internships & Impact',
    title: 'Alfido Tech Impact',
    prompt: 'What were Tarun’s key contributions at Alfido Tech?',
  },
  {
    id: 'reliability',
    category: 'Internships & Impact',
    title: 'Model Reliability Checks',
    prompt: 'How does Tarun evaluate model reliability before shipping?',
  },
  {
    id: 'conformal',
    category: 'Research & Math',
    title: 'Conformal Prediction',
    prompt: 'Explain Conformal Prediction simply with an intuition-first example.',
  },
  {
    id: 'hallucination',
    category: 'Research & Math',
    title: 'Hallucination Detection',
    prompt: 'What methods are most practical for catching LLM hallucinations in RAG?',
  },
  {
    id: 'math-stack',
    category: 'Research & Math',
    title: 'ML & Stats Foundations',
    prompt: 'Which math and statistics topics power Tarun’s machine learning work?',
  },
  {
    id: 'japanese',
    category: 'Japan & Personal',
    title: 'Japanese Learning Streak',
    prompt: 'Tell me about Tarun’s Japanese learning streak and interest in Japan.',
  },
  {
    id: 'hobbies',
    category: 'Japan & Personal',
    title: 'Anime & Creative Side',
    prompt: 'What are Tarun’s hobbies outside of coding and AI research?',
  },
  {
    id: 'stack',
    category: 'Japan & Personal',
    title: 'Daily Engineering Stack',
    prompt: 'What tools, languages, and frameworks does Tarun use day to day?',
  },
];

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#F4D292]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getWindowDimensions(expanded: boolean): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return expanded ? { width: 700, height: 660 } : { width: 424, height: 584 };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 640;

  if (isMobile) {
    return {
      width: Math.max(296, vw - 20),
      height: expanded
        ? Math.min(Math.max(460, vh - 96), 740)
        : Math.min(Math.max(430, vh * 0.72), 560),
    };
  }

  return expanded
    ? {
        width: Math.min(720, vw - 36),
        height: Math.min(684, vh - 104),
      }
    : {
        width: Math.min(428, vw - 32),
        height: Math.min(588, vh - 108),
      };
}

interface ViewportBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function getHeaderClearance(): number {
  if (typeof document === 'undefined') return 72;
  const header = document.querySelector('header');
  if (!header) return 72;
  const rect = header.getBoundingClientRect();
  if (rect.height <= 0) return 72;
  return Math.min(96, Math.max(56, Math.ceil(rect.bottom + 8)));
}

function getViewportBounds(width: number, height: number): ViewportBounds {
  if (typeof window === 'undefined') {
    return { minX: 12, maxX: 640, minY: 72, maxY: 480 };
  }
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const pad = vw < 640 ? 10 : 12;
  const topPad = getHeaderClearance();
  const maxX = Math.max(pad, vw - width - pad);
  const maxY = Math.max(topPad, vh - height - pad);
  return { minX: pad, maxX, minY: topPad, maxY };
}

function clampWithBounds(x: number, y: number, bounds: ViewportBounds): { x: number; y: number } {
  return {
    x: Math.min(Math.max(bounds.minX, x), bounds.maxX),
    y: Math.min(Math.max(bounds.minY, y), bounds.maxY),
  };
}

function clampWindowPos(
  x: number,
  y: number,
  width: number,
  height: number
): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  const bounds = getViewportBounds(width, height);
  const clamped = clampWithBounds(x, y, bounds);
  return {
    x: Math.round(clamped.x),
    y: Math.round(clamped.y),
  };
}

function getDefaultWindowPos(width: number, height: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 24, y: 80 };
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const isMobile = vw < 640;
  const rightGap = isMobile ? 10 : 24;
  const bottomGap = isMobile ? 68 : 24;
  return clampWindowPos(vw - width - rightGap, vh - height - bottomGap, width, height);
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const DRAG_FOLLOW_RATE = 34; // exponential follow responsiveness while holding pointer
const MOMENTUM_DAMPING_RATE = 7.6; // smooth deceleration rate on release
const SPRING_SETTLE_RATE = 18; // spring rate for resize / snap-back / expand animations
const MAX_VELOCITY = 2200; // px/s safety clamp
const MIN_FLING_SPEED = 90; // px/s minimum release speed to trigger glide
const EDGE_RESTITUTION = 0.24; // subtle damped bounce against viewport walls
const SETTLE_SPEED = 10; // px/s stop threshold
const SETTLE_DIST = 0.35; // px stop threshold

interface PointerSample {
  x: number;
  y: number;
  t: number;
}

function recordPointerSample(
  samples: PointerSample[],
  clientX: number,
  clientY: number,
  now: number
): void {
  samples.push({ x: clientX, y: clientY, t: now });
  while (samples.length > 1 && now - samples[0].t > 85) {
    samples.shift();
  }
}

function computeReleaseVelocity(
  samples: PointerSample[],
  now: number
): { vx: number; vy: number } {
  while (samples.length > 1 && now - samples[0].t > 95) {
    samples.shift();
  }
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (now - last.t > 65) return { vx: 0, vy: 0 };
  const dt = (last.t - first.t) / 1000;
  if (dt < 0.008) return { vx: 0, vy: 0 };

  const rawVx = (last.x - first.x) / dt;
  const rawVy = (last.y - first.y) / dt;
  const mag = Math.hypot(rawVx, rawVy);
  if (mag <= MAX_VELOCITY) return { vx: rawVx, vy: rawVy };
  const scale = MAX_VELOCITY / mag;
  return { vx: rawVx * scale, vy: rawVy * scale };
}

function readWindowPrefs(): WindowPrefs {
  if (typeof window === 'undefined') {
    return { x: null, y: null, expanded: false };
  }
  try {
    const raw = window.localStorage.getItem(WINDOW_PREFS_KEY);
    if (!raw) return { x: null, y: null, expanded: false };
    const parsed = JSON.parse(raw) as Partial<WindowPrefs>;
    return {
      x: typeof parsed.x === 'number' && Number.isFinite(parsed.x) ? parsed.x : null,
      y: typeof parsed.y === 'number' && Number.isFinite(parsed.y) ? parsed.y : null,
      expanded: Boolean(parsed.expanded),
    };
  } catch {
    return { x: null, y: null, expanded: false };
  }
}

function saveWindowPrefs(prefs: WindowPrefs): void {
  try {
    window.localStorage.setItem(WINDOW_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

const EQ_BARS = [
  { delay: '0ms', dur: '920ms', base: 0.72 },
  { delay: '180ms', dur: '780ms', base: 1.0 },
  { delay: '90ms', dur: '1040ms', base: 0.86 },
  { delay: '260ms', dur: '840ms', base: 0.64 },
  { delay: '140ms', dur: '960ms', base: 0.92 },
];

export const SenseiStudioDashboard: React.FC<SenseiStudioDashboardProps> = ({
  config,
  messages,
  input,
  onInputChange,
  isLoading,
  streamingId,
  errorMsg,
  lastFailedPrompt,
  soundLevel,
  roamingEnabled,
  onSubmit,
  onSendMessage,
  onAbortStream,
  onResetChat,
  onSelectSoundLevel,
  onTestSound,
  onToggleRoaming,
  onClose,
  onBoop,
  onAvatarHover,
  renderSprite,
}) => {
  const initialPrefs = useMemo(() => readWindowPrefs(), []);
  const [expanded, setExpanded] = useState<boolean>(initialPrefs.expanded);
  const [activeTab, setActiveTab] = useState<StudioTab>('chat');
  const [topicQuery, setTopicQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [resetToast, setResetToast] = useState<string>('');
  const [booping, setBooping] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [mobileViewportStyle, setMobileViewportStyle] = useState<{
    height: string;
    top: string;
  }>({ height: '100dvh', top: '0px' });
  const sheetSwipeYRef = useRef<number | null>(null);
  const isMobileSheetRef = useRef(isMobileSheet);
  isMobileSheetRef.current = isMobileSheet;

  const [dims, setDims] = useState<{ width: number; height: number }>(() =>
    getWindowDimensions(initialPrefs.expanded)
  );
  const initialPos = useMemo(() => {
    const size = getWindowDimensions(initialPrefs.expanded);
    if (initialPrefs.x !== null && initialPrefs.y !== null) {
      return clampWindowPos(initialPrefs.x, initialPrefs.y, size.width, size.height);
    }
    return getDefaultWindowPos(size.width, size.height);
  }, [initialPrefs.expanded, initialPrefs.x, initialPrefs.y]);

  const windowRef = useRef<HTMLElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boopTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const dimsRef = useRef(dims);
  dimsRef.current = dims;
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;

  const physRef = useRef<{
    mode: 'idle' | 'drag' | 'glide' | 'spring';
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    vx: number;
    vy: number;
    lastTime: number;
    bounds: ViewportBounds;
    persistOnSettle: boolean;
  }>({
    mode: 'idle',
    x: initialPos.x,
    y: initialPos.y,
    targetX: initialPos.x,
    targetY: initialPos.y,
    vx: 0,
    vy: 0,
    lastTime: 0,
    bounds: getViewportBounds(dims.width, dims.height),
    persistOnSettle: false,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    captureEl: HTMLDivElement | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    samples: PointerSample[];
  }>({
    active: false,
    pointerId: -1,
    captureEl: null,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    samples: [],
  });

  const applyTransform = useCallback((x: number, y: number, active: boolean) => {
    const el = windowRef.current;
    if (!el) return;
    if (isMobileSheetRef.current) {
      el.style.transform = '';
      el.style.willChange = 'auto';
      return;
    }
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    el.style.willChange = active ? 'transform' : 'auto';
  }, []);

  const stopPhysicsLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stepPhysics = useCallback(
    (now: number) => {
      const p = physRef.current;
      const rawDt = p.lastTime > 0 ? (now - p.lastTime) / 1000 : 1 / 60;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      p.lastTime = now;

      const bounds = p.bounds;

      if (p.mode === 'drag') {
        const clampedTarget = clampWithBounds(p.targetX, p.targetY, bounds);
        const alpha = 1 - Math.exp(-DRAG_FOLLOW_RATE * dt);
        const nextX = p.x + (clampedTarget.x - p.x) * alpha;
        const nextY = p.y + (clampedTarget.y - p.y) * alpha;
        const clamped = clampWithBounds(nextX, nextY, bounds);
        p.x = clamped.x;
        p.y = clamped.y;
        applyTransform(p.x, p.y, true);
        rafRef.current = window.requestAnimationFrame(stepPhysics);
        return;
      }

      if (p.mode === 'glide') {
        const damp = Math.exp(-MOMENTUM_DAMPING_RATE * dt);
        p.vx *= damp;
        p.vy *= damp;

        let nextX = p.x + p.vx * dt;
        let nextY = p.y + p.vy * dt;

        // Soft damped bounce at viewport boundary clamps
        if (nextX < bounds.minX) {
          nextX = bounds.minX;
          p.vx = Math.abs(p.vx) > 140 ? -p.vx * EDGE_RESTITUTION : 0;
        } else if (nextX > bounds.maxX) {
          nextX = bounds.maxX;
          p.vx = Math.abs(p.vx) > 140 ? -p.vx * EDGE_RESTITUTION : 0;
        }

        if (nextY < bounds.minY) {
          nextY = bounds.minY;
          p.vy = Math.abs(p.vy) > 140 ? -p.vy * EDGE_RESTITUTION : 0;
        } else if (nextY > bounds.maxY) {
          nextY = bounds.maxY;
          p.vy = Math.abs(p.vy) > 140 ? -p.vy * EDGE_RESTITUTION : 0;
        }

        p.x = nextX;
        p.y = nextY;

        const speed = Math.hypot(p.vx, p.vy);
        if (speed < SETTLE_SPEED) {
          const settled = clampWithBounds(Math.round(p.x), Math.round(p.y), bounds);
          p.x = settled.x;
          p.y = settled.y;
          p.vx = 0;
          p.vy = 0;
          p.mode = 'idle';
          rafRef.current = null;
          applyTransform(settled.x, settled.y, false);
          if (p.persistOnSettle) {
            p.persistOnSettle = false;
            saveWindowPrefs({
              x: settled.x,
              y: settled.y,
              expanded: expandedRef.current,
            });
          }
          return;
        }

        applyTransform(p.x, p.y, true);
        rafRef.current = window.requestAnimationFrame(stepPhysics);
        return;
      }

      if (p.mode === 'spring') {
        const target = clampWithBounds(p.targetX, p.targetY, bounds);
        const alpha = 1 - Math.exp(-SPRING_SETTLE_RATE * dt);
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const nextX = p.x + dx * alpha;
        const nextY = p.y + dy * alpha;
        const clamped = clampWithBounds(nextX, nextY, bounds);
        p.x = clamped.x;
        p.y = clamped.y;

        if (Math.hypot(target.x - p.x, target.y - p.y) < SETTLE_DIST) {
          const settled = clampWithBounds(Math.round(target.x), Math.round(target.y), bounds);
          p.x = settled.x;
          p.y = settled.y;
          p.vx = 0;
          p.vy = 0;
          p.mode = 'idle';
          rafRef.current = null;
          applyTransform(settled.x, settled.y, false);
          if (p.persistOnSettle) {
            p.persistOnSettle = false;
            saveWindowPrefs({
              x: settled.x,
              y: settled.y,
              expanded: expandedRef.current,
            });
          }
          return;
        }

        applyTransform(p.x, p.y, true);
        rafRef.current = window.requestAnimationFrame(stepPhysics);
        return;
      }

      rafRef.current = null;
    },
    [applyTransform]
  );

  const ensurePhysicsLoop = useCallback(() => {
    if (rafRef.current === null) {
      physRef.current.lastTime = performance.now();
      rafRef.current = window.requestAnimationFrame(stepPhysics);
    }
  }, [stepPhysics]);

  const moveToTarget = useCallback(
    (x: number, y: number, width: number, height: number, persist: boolean) => {
      const bounds = getViewportBounds(width, height);
      const clamped = clampWithBounds(Math.round(x), Math.round(y), bounds);
      const p = physRef.current;
      p.bounds = bounds;
      p.targetX = clamped.x;
      p.targetY = clamped.y;
      p.vx = 0;
      p.vy = 0;
      p.persistOnSettle = persist;

      if (prefersReducedMotion()) {
        stopPhysicsLoop();
        p.mode = 'idle';
        p.x = clamped.x;
        p.y = clamped.y;
        applyTransform(clamped.x, clamped.y, false);
        if (persist) {
          saveWindowPrefs({ x: clamped.x, y: clamped.y, expanded: expandedRef.current });
        }
        return;
      }

      p.mode = 'spring';
      ensurePhysicsLoop();
    },
    [applyTransform, ensurePhysicsLoop, stopPhysicsLoop]
  );

  // Set initial DOM transform before first paint so React never fights rAF physics
  useLayoutEffect(() => {
    applyTransform(physRef.current.x, physRef.current.y, false);
  }, [applyTransform]);

  // Cleanup timers and animation frame on unmount
  useEffect(() => {
    return () => {
      stopPhysicsLoop();
      if (boopTimerRef.current) window.clearTimeout(boopTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [stopPhysicsLoop]);

  // Lock background page scroll while full-screen mobile sheet is active
  useEffect(() => {
    if (!isMobileSheet) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [isMobileSheet]);

  // Re-clamp desktop window dimensions & sync mobile sheet height with visualViewport (iOS/Android software keyboard)
  useEffect(() => {
    const syncViewport = () => {
      const mobile = window.innerWidth < 768;
      isMobileSheetRef.current = mobile;
      setIsMobileSheet(mobile);

      if (mobile) {
        stopPhysicsLoop();
        const vv = window.visualViewport;
        if (vv) {
          setMobileViewportStyle({
            height: `${Math.round(vv.height)}px`,
            top: `${Math.max(0, Math.round(vv.offsetTop))}px`,
          });
        } else {
          setMobileViewportStyle({ height: '100dvh', top: '0px' });
        }
        applyTransform(0, 0, false);
        return;
      }

      const nextDims = getWindowDimensions(expandedRef.current);
      dimsRef.current = nextDims;
      setDims(nextDims);
      const bounds = getViewportBounds(nextDims.width, nextDims.height);
      const p = physRef.current;
      p.bounds = bounds;
      const clamped = clampWithBounds(p.x, p.y, bounds);
      if (p.mode === 'drag') {
        p.targetX = Math.min(Math.max(bounds.minX, p.targetX), bounds.maxX);
        p.targetY = Math.min(Math.max(bounds.minY, p.targetY), bounds.maxY);
        p.x = clamped.x;
        p.y = clamped.y;
        applyTransform(clamped.x, clamped.y, true);
        return;
      }
      moveToTarget(clamped.x, clamped.y, nextDims.width, nextDims.height, false);
    };

    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    window.visualViewport?.addEventListener('resize', syncViewport, { passive: true });
    window.visualViewport?.addEventListener('scroll', syncViewport, { passive: true });
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
    };
  }, [applyTransform, moveToTarget, stopPhysicsLoop]);

  // Keep chat scrolled to newest reply
  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({
        behavior: streamingId ? 'auto' : 'smooth',
      });
    }
  }, [messages, isLoading, streamingId, activeTab]);

  // Autofocus input when opening or returning to Chat tab
  useEffect(() => {
    if (activeTab === 'chat') {
      const t = window.setTimeout(() => inputRef.current?.focus(), 70);
      return () => window.clearTimeout(t);
    }
  }, [activeTab]);

  const showToast = useCallback((label: string) => {
    setResetToast(label);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setResetToast(''), 1800);
  }, []);

  const handleToggleExpand = useCallback(() => {
    const next = !expandedRef.current;
    const nextDims = getWindowDimensions(next);
    // Anchor expansion from bottom-right edge so it feels natural
    const rightEdge = physRef.current.x + dimsRef.current.width;
    const bottomEdge = physRef.current.y + dimsRef.current.height;
    expandedRef.current = next;
    dimsRef.current = nextDims;
    setExpanded(next);
    setDims(nextDims);
    moveToTarget(
      rightEdge - nextDims.width,
      bottomEdge - nextDims.height,
      nextDims.width,
      nextDims.height,
      true
    );
  }, [moveToTarget]);

  const handleResetPosition = useCallback(() => {
    const nextPos = getDefaultWindowPos(dimsRef.current.width, dimsRef.current.height);
    moveToTarget(nextPos.x, nextPos.y, dimsRef.current.width, dimsRef.current.height, true);
    showToast('Position reset');
  }, [moveToTarget, showToast]);

  const handleResetConversation = useCallback(() => {
    onResetChat();
    setActiveTab('chat');
    showToast('Chat cleared');
  }, [onResetChat, showToast]);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobileSheetRef.current) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Do not hijack clicks on interactive header controls
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    e.preventDefault();

    const now = performance.now();
    const bounds = getViewportBounds(dimsRef.current.width, dimsRef.current.height);
    const live = clampWithBounds(physRef.current.x, physRef.current.y, bounds);

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      captureEl: e.currentTarget,
      startX: e.clientX,
      startY: e.clientY,
      origX: live.x,
      origY: live.y,
      samples: [{ x: e.clientX, y: e.clientY, t: now }],
    };

    const p = physRef.current;
    p.bounds = bounds;
    p.mode = 'drag';
    p.x = live.x;
    p.y = live.y;
    p.targetX = live.x;
    p.targetY = live.y;
    p.vx = 0;
    p.vy = 0;
    p.persistOnSettle = false;

    setIsDragging(true);
    ensurePhysicsLoop();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Window listeners still drive the drag smoothly if capture fails
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const finishDrag = (e?: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr.active) return;
      if (e && dr.pointerId !== e.pointerId) return;

      const captureEl = dr.captureEl;
      const pointerId = dr.pointerId;
      dr.active = false;
      dr.captureEl = null;

      if (captureEl) {
        try {
          if (captureEl.hasPointerCapture(pointerId)) {
            captureEl.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore release errors
        }
      }

      const now = performance.now();
      const bounds = getViewportBounds(dimsRef.current.width, dimsRef.current.height);
      const p = physRef.current;
      p.bounds = bounds;

      const { vx, vy } = e && e.type !== 'pointercancel'
        ? computeReleaseVelocity(dr.samples, now)
        : { vx: 0, vy: 0 };
      dr.samples.length = 0;

      setIsDragging(false);

      const speed = Math.hypot(vx, vy);
      if (!prefersReducedMotion() && speed >= MIN_FLING_SPEED) {
        p.mode = 'glide';
        p.vx = vx;
        p.vy = vy;
        p.persistOnSettle = true;
        ensurePhysicsLoop();
        return;
      }

      // Smoothly damp any remaining sub-pixel follow lag into final clamped rest position
      const clampedTarget = clampWithBounds(Math.round(p.targetX), Math.round(p.targetY), bounds);
      if (
        !prefersReducedMotion() &&
        Math.hypot(clampedTarget.x - p.x, clampedTarget.y - p.y) >= SETTLE_DIST
      ) {
        p.mode = 'spring';
        p.targetX = clampedTarget.x;
        p.targetY = clampedTarget.y;
        p.vx = 0;
        p.vy = 0;
        p.persistOnSettle = true;
        ensurePhysicsLoop();
        return;
      }

      stopPhysicsLoop();
      p.mode = 'idle';
      p.x = clampedTarget.x;
      p.y = clampedTarget.y;
      p.vx = 0;
      p.vy = 0;
      p.persistOnSettle = false;
      applyTransform(clampedTarget.x, clampedTarget.y, false);
      saveWindowPrefs({
        x: clampedTarget.x,
        y: clampedTarget.y,
        expanded: expandedRef.current,
      });
    };

    const onWindowMove = (e: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr.active || dr.pointerId !== e.pointerId) return;
      const now = performance.now();
      recordPointerSample(dr.samples, e.clientX, e.clientY, now);

      const p = physRef.current;
      const nextX = dr.origX + (e.clientX - dr.startX);
      const nextY = dr.origY + (e.clientY - dr.startY);
      const clamped = clampWithBounds(nextX, nextY, p.bounds);
      p.targetX = clamped.x;
      p.targetY = clamped.y;
      ensurePhysicsLoop();
    };

    const onWindowBlur = () => finishDrag();

    window.addEventListener('pointermove', onWindowMove, { passive: true });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [applyTransform, ensurePhysicsLoop, isDragging, stopPhysicsLoop]);

  const handleHeaderDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    handleToggleExpand();
  };

  const handleAvatarBoop = (e: React.MouseEvent<HTMLButtonElement>) => {
    setBooping(false);
    window.requestAnimationFrame(() => {
      setBooping(true);
      if (boopTimerRef.current) window.clearTimeout(boopTimerRef.current);
      boopTimerRef.current = window.setTimeout(() => setBooping(false), 380);
    });
    onBoop(e);
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked silently
    }
  };

  const handleAskPrompt = (prompt: string) => {
    setActiveTab('chat');
    onSendMessage(prompt);
  };

  const filteredTopics = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    if (!q) return CURATED_TOPICS;
    return CURATED_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.prompt.toLowerCase().includes(q)
    );
  }, [topicQuery]);

  const groupedTopics = useMemo(() => {
    const map = new Map<string, TopicItem[]>();
    for (const item of filteredTopics) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [filteredTopics]);

  const tabIndex = activeTab === 'chat' ? 0 : activeTab === 'topics' ? 1 : 2;
  const userMessageCount = messages.filter((m) => m.role === 'user').length;
  const eqGain =
    soundLevel === 'mute' ? 0 : soundLevel === 'low' ? 0.48 : soundLevel === 'medium' ? 0.78 : 1;

  return (
    <aside
      ref={windowRef}
      role="dialog"
      aria-modal={isMobileSheet ? 'true' : undefined}
      aria-label={`${config.name} studio dashboard`}
      data-dragging={isDragging ? 'true' : 'false'}
      data-mobile-sheet={isMobileSheet ? 'true' : 'false'}
      className={
        isMobileSheet
          ? 'sensei-studio-window sensei-mobile-sheet flex flex-col overflow-hidden'
          : 'sensei-studio-window fixed top-0 left-0 z-[85] flex flex-col overflow-hidden rounded-2xl'
      }
      style={
        isMobileSheet
          ? {
              height: mobileViewportStyle.height,
              top: mobileViewportStyle.top,
              bottom: 'auto',
            }
          : {
              width: `${dims.width}px`,
              height: `${dims.height}px`,
            }
      }
    >
      <div className="sensei-studio-deck-inner flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Subtle pull-down dismiss bar on full-screen mobile sheet */}
      {isMobileSheet && (
        <div
          aria-hidden="true"
          className="flex shrink-0 justify-center bg-[#181411] pt-2 pb-0.5"
        >
          <span className="h-1 w-10 rounded-full bg-[#E5B362]/45" />
        </div>
      )}

      {/* Top machined amber-brass hairline edge */}
      <div aria-hidden="true" className="sensei-studio-brass-line h-[1.5px] w-full shrink-0" />

      {/* Draggable Obsidian Header Bar (swipe down to close on mobile sheet) */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onDoubleClick={isMobileSheet ? undefined : handleHeaderDoubleClick}
        onTouchStart={(e) => {
          if (!isMobileSheet) return;
          if ((e.target as HTMLElement).closest('button, input, a')) return;
          sheetSwipeYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          if (!isMobileSheet) return;
          const startY = sheetSwipeYRef.current;
          const endY = e.changedTouches[0]?.clientY ?? null;
          sheetSwipeYRef.current = null;
          if (startY !== null && endY !== null && endY - startY > 68) {
            onClose();
          }
        }}
        title={isMobileSheet ? 'Swipe down to close' : 'Drag to move · Double-click to resize'}
        className={`sensei-studio-header flex shrink-0 touch-none items-center justify-between gap-2 px-3.5 py-2.5 select-none ${
          isMobileSheet ? '' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="relative z-10 flex min-w-0 items-center gap-2.5">
          {/* Subtle 6-dot tactile brass drag grip (desktop/tablet floating mode) */}
          {!isMobileSheet && (
            <span
              aria-hidden="true"
              className="grid shrink-0 grid-cols-2 gap-[3px] opacity-55"
            >
              {[0, 1, 2, 3, 4, 5].map((d) => (
                <span
                  key={d}
                  className="h-[3px] w-[3px] rounded-full bg-[#E5B362]"
                />
              ))}
            </span>
          )}

          {/* Boopable Obsidian-Framed Sensei-AI Pixel Avatar */}
          <button
            type="button"
            onClick={handleAvatarBoop}
            onMouseEnter={onAvatarHover}
            data-booping={booping ? 'true' : 'false'}
            aria-label={`Boop ${config.name}`}
            title="Boop Sensei-AI"
            className="sensei-studio-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E5B362]/55 bg-[#261F18] shadow-[0_3px_10px_rgba(0,0,0,0.45)] transition-colors hover:border-[#F4D292]"
          >
            {renderSprite(isLoading ? 'walkA' : 'happy', 26)}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-display text-[15px] leading-tight font-semibold tracking-[0.01em] text-[#F6F0E4]">
                {config.name}
              </p>
              {isLoading && (
                <span
                  aria-label="Generating reply"
                  className="sensei-studio-live-dot h-2 w-2 shrink-0 rounded-full bg-[#38B58A]"
                />
              )}
            </div>
            <p className="truncate text-[11px] font-medium tracking-[0.02em] text-[#E5B362]">
              {isDragging ? 'Moving window…' : "Tarun's Studio Guide"}
            </p>
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          {resetToast && (
            <span className="hidden text-[11px] font-medium text-[#F4D292] sm:inline">
              {resetToast}
            </span>
          )}
          {!isMobileSheet && (
            <button
              type="button"
              onClick={handleToggleExpand}
              aria-label={expanded ? 'Compact Sensei-AI window' : 'Expand Sensei-AI window'}
              title={expanded ? 'Compact view' : 'Expand view'}
              className="sensei-studio-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-lg"
            >
              {expanded ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="4 14 10 14 10 20" />
                  <polyline points="20 10 14 10 14 4" />
                  <line x1="14" y1="10" x2="21" y2="3" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="15 3 21 3 21 9" />
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${config.name} studio`}
            title="Close (Esc)"
            className={`sensei-studio-btn-ghost inline-flex items-center justify-center rounded-lg ${
              isMobileSheet ? 'h-11 w-11' : 'h-8 w-8'
            }`}
          >
            <svg width={isMobileSheet ? '18' : '14'} height={isMobileSheet ? '18' : '14'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Sliding Segmented Tab Switcher (Chat · Topics · Controls) */}
      <div
        role="tablist"
        aria-label="Sensei-AI studio views"
        className="relative grid shrink-0 grid-cols-3 border-b border-[#E5B362]/15 bg-[#151210]"
      >
        {(
          [
            { id: 'chat', label: 'Chat', meta: userMessageCount > 0 ? String(userMessageCount) : '' },
            { id: 'topics', label: 'Topics', meta: String(CURATED_TOPICS.length) },
            { id: 'controls', label: 'Controls', meta: '' },
          ] as { id: StudioTab; label: string; meta: string }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 text-[12.5px] font-semibold tracking-[0.015em] whitespace-nowrap transition-colors ${
                isMobileSheet ? 'h-11' : 'h-10'
              } ${
                active ? 'text-[#F4D292]' : 'text-[#A69A87] hover:text-[#F6F0E4]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.meta && (
                <span
                  className={`font-mono-num text-[10.5px] ${
                    active ? 'text-[#E5B362]' : 'text-[#7C7162]'
                  }`}
                >
                  {tab.meta}
                </span>
              )}
            </button>
          );
        })}

        {/* Animated sliding amber-brass indicator */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/3 bg-[#E5B362] shadow-[0_0_10px_rgba(229,179,98,0.55)] transition-transform duration-200 ease-out"
          style={{ transform: `translate3d(${tabIndex * 100}%, 0, 0)` }}
        />
      </div>

      {/* TAB 1: CHAT */}
      {activeTab === 'chat' && (
        <div key="tab-chat" className="sensei-studio-tab-panel flex min-h-0 flex-1 flex-col">
          <div className="sensei-studio-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isLiveStreaming = msg.id === streamingId;
              const isCopied = copiedId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`sensei-studio-msg flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 px-0.5">
                    <span className="text-[11px] font-medium tracking-[0.02em] text-[#A69A87]">
                      {isUser ? 'You' : config.name}
                    </span>
                    {!isUser && !isLiveStreaming && (
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(msg.id, msg.content)}
                        aria-label="Copy reply"
                        className="text-[11px] font-medium text-[#8D806E] transition-colors hover:text-[#F4D292]"
                      >
                        {isCopied ? 'Copied' : 'Copy'}
                      </button>
                    )}
                  </div>

                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-[1.6] tracking-[0.01em] whitespace-pre-wrap ${
                      isUser ? 'sensei-studio-msg-user rounded-tr-md' : 'sensei-studio-msg-bot rounded-tl-md'
                    }`}
                  >
                    {renderFormattedText(msg.content)}
                    {isLiveStreaming && (
                      <span
                        aria-hidden="true"
                        className="sensei-studio-caret ml-1 inline-block h-3.5 w-[7px] rounded-[1px] bg-[#E5B362] align-middle"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Starter Prompts on Clean Fresh Conversation */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-1">
                <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
                  <span className="text-[11.5px] font-semibold tracking-[0.02em] text-[#E5B362]">
                    Quick starters
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('topics')}
                    className="text-[11.5px] font-medium text-[#A69A87] transition-colors hover:text-[#F4D292]"
                  >
                    Browse all {CURATED_TOPICS.length} →
                  </button>
                </div>
                <div className={`grid gap-2 ${expanded ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {config.starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleAskPrompt(prompt)}
                      className="sensei-studio-card group flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] leading-snug font-medium text-[#ECE3D3]"
                    >
                      <span>{prompt}</span>
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-[#8D806E] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#F4D292]"
                      >
                        ↗
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Animated 3-Bar Amber Brass Thinking Wave */}
            {isLoading && !streamingId && (
              <div className="sensei-studio-msg flex flex-col items-start">
                <span className="mb-1 px-0.5 text-[11px] font-medium text-[#A69A87]">
                  {config.name}
                </span>
                <div
                  className="sensei-studio-msg-bot flex items-center gap-1.5 rounded-2xl rounded-tl-md px-4 py-3"
                  aria-label={`${config.name} is thinking`}
                >
                  {[0, 140, 280].map((delay) => (
                    <span
                      key={delay}
                      className="sensei-studio-think-bar inline-block h-4 w-[4px] rounded-full bg-[#E5B362]"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Inline Error & Retry Card */}
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#E06B6B]/45 bg-[#2A1717] p-3.5 text-[13px] text-[#F9D5D5]"
              >
                <p className="font-medium">{errorMsg}</p>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => onSendMessage(lastFailedPrompt)}
                    className="mt-2 rounded-lg border border-[#E06B6B]/55 bg-[#3A1E1E] px-3 py-1 text-xs font-semibold text-[#FCE7E7] transition-colors hover:bg-[#E06B6B] hover:text-[#15110C]"
                  >
                    Retry question
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Recessed Studio Composer Bar */}
          <form
            onSubmit={onSubmit}
            className="shrink-0 border-t border-[#E5B362]/15 bg-[#14110F] px-3.5 py-3"
          >
            <label htmlFor="sensei-studio-input" className="sr-only">
              Ask {config.name} a question about Tarun
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#E5B362]/24 bg-[#1D1814] p-1.5 transition-all focus-within:border-[#E5B362]/85 focus-within:ring-2 focus-within:ring-[#E5B362]/28">
              <input
                ref={inputRef}
                id="sensei-studio-input"
                type="text"
                value={input}
                onChange={(e) => onInputChange(e.target.value)}
                disabled={isLoading}
                maxLength={600}
                placeholder="Ask about projects, AI/ML, or Japan…"
                className="sensei-studio-bare-input min-h-[40px] min-w-0 flex-1 rounded-lg bg-transparent px-2.5 text-[16px] text-[#F6F0E4] placeholder:text-[#8D806E] focus:outline-none disabled:opacity-60 md:h-9 md:min-h-0 md:text-[13.5px]"
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={onAbortStream}
                  className="min-h-[40px] shrink-0 rounded-lg border border-[#E06B6B]/55 bg-[#341B1B] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#FCA5A5] transition-colors hover:bg-[#E06B6B] hover:text-[#15110C] md:min-h-0"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="sensei-studio-btn-brass min-h-[40px] shrink-0 rounded-lg px-4 py-1.5 text-xs font-bold whitespace-nowrap md:min-h-0"
                >
                  Send
                </button>
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-[#7D7160]">
              <span>Enter to send · Esc to close</span>
              <span className="font-mono-num">{input.length}/600</span>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: TOPICS DECK */}
      {activeTab === 'topics' && (
        <div key="tab-topics" className="sensei-studio-tab-panel flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 border-b border-[#E5B362]/12 px-4 py-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#E5B362]/22 bg-[#1D1814] px-3 py-2 transition-all focus-within:border-[#E5B362]/85 focus-within:ring-2 focus-within:ring-[#E5B362]/28">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#BDB09C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder="Filter topics (RAG, internship, Japan…)"
                aria-label="Filter Sensei-AI topics"
                className="sensei-studio-bare-input min-w-0 flex-1 bg-transparent text-[16px] text-[#F6F0E4] placeholder:text-[#8D806E] focus:outline-none md:text-[13px]"
              />
              {topicQuery && (
                <button
                  type="button"
                  onClick={() => setTopicQuery('')}
                  className="text-[11px] font-medium text-[#E5B362] hover:text-[#F4D292]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="sensei-studio-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4">
            {groupedTopics.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <p className="text-[14px] font-medium text-[#F6F0E4]">
                  No topics match &ldquo;{topicQuery}&rdquo;
                </p>
                <p className="mt-1 text-[12.5px] text-[#8D806E]">
                  Try asking directly in Chat or clear the search filter.
                </p>
                <button
                  type="button"
                  onClick={() => setTopicQuery('')}
                  className="sensei-studio-btn-ghost mt-3 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                >
                  Show all topics
                </button>
              </div>
            ) : (
              groupedTopics.map(([category, items]) => (
                <div key={category}>
                  <p className="mb-2 px-0.5 text-[11.5px] font-semibold tracking-[0.02em] text-[#E5B362]">
                    {category}
                  </p>
                  <div className={`grid gap-2 ${expanded ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAskPrompt(item.prompt)}
                        className="sensei-studio-card group rounded-xl p-3 text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#F6F0E4] group-hover:text-[#F4D292]">
                            {item.title}
                          </span>
                          <span
                            aria-hidden="true"
                            className="shrink-0 text-xs text-[#8D806E] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#F4D292]"
                          >
                            ↗
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#A69A87]">
                          {item.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STUDIO CONTROLS */}
      {activeTab === 'controls' && (
        <div
          key="tab-controls"
          className="sensei-studio-tab-panel sensei-studio-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {/* 8-Bit Audio Console with Live Equalizer */}
          <div className="rounded-2xl border border-[#E5B362]/18 bg-[#1A1613] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-semibold text-[#F6F0E4]">8-Bit Sound</p>
                <p className="text-[12px] text-[#A69A87]">
                  Chiptune clicks, chirps, and reply chimes
                </p>
              </div>
              {/* Animated 5-Bar Brass Equalizer */}
              <div
                aria-hidden="true"
                className="flex h-7 items-end gap-[3px] px-1"
              >
                {EQ_BARS.map((bar, i) => (
                  <span
                    key={i}
                    data-muted={soundLevel === 'mute' ? 'true' : 'false'}
                    className="sensei-studio-eq-bar block w-[4px] rounded-full bg-gradient-to-t from-[#B8802E] to-[#F4D292]"
                    style={{
                      height: `${Math.round(24 * bar.base * (eqGain || 0.35))}px`,
                      animationDelay: bar.delay,
                      animationDuration: bar.dur,
                    }}
                  />
                ))}
              </div>
            </div>

            <div
              className="mt-3.5 grid grid-cols-4 gap-1.5"
              role="group"
              aria-label="Sensei-AI sound volume"
            >
              {SOUND_LEVELS.map((lvl) => {
                const active = soundLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectSoundLevel(lvl.id)}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'sensei-studio-btn-brass'
                        : 'sensei-studio-btn-ghost'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onTestSound}
              disabled={soundLevel === 'mute'}
              className="sensei-studio-btn-ghost mt-2.5 w-full rounded-lg py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {soundLevel === 'mute' ? 'Audio muted' : 'Play preview chime'}
            </button>
          </div>

          {/* Mascot & Window Preferences */}
          <div className="divide-y divide-[#F6F0E4]/8 rounded-2xl border border-[#F6F0E4]/10 bg-[#1A1613]">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div>
                <p className="text-[13.5px] font-semibold text-[#F6F0E4]">Bot Roaming</p>
                <p className="text-[12px] text-[#A69A87]">
                  Let the icon patrol the screen while closed
                </p>
              </div>
              <button
                type="button"
                aria-pressed={roamingEnabled}
                onClick={onToggleRoaming}
                className={`min-w-[84px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  roamingEnabled
                    ? 'sensei-studio-btn-brass'
                    : 'sensei-studio-btn-ghost'
                }`}
              >
                {roamingEnabled ? 'On' : 'Paused'}
              </button>
            </div>

            {!isMobileSheet && (
              <>
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#F6F0E4]">Window Size</p>
                    <p className="text-[12px] text-[#A69A87]">
                      Switch between compact card and wide studio
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleExpand}
                    className="sensei-studio-btn-ghost min-w-[84px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                  >
                    {expanded ? 'Compact' : 'Expand'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#F6F0E4]">Window Position</p>
                    <p className="text-[12px] text-[#A69A87]">
                      Snap back to the bottom-right corner
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetPosition}
                    className="sensei-studio-btn-ghost min-w-[84px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                  >
                    Snap Back
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Conversation Maintenance */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E06B6B]/24 bg-[#1D1514] px-4 py-3.5">
            <div>
              <p className="text-[13.5px] font-semibold text-[#F6F0E4]">Reset Conversation</p>
              <p className="text-[12px] text-[#A69A87]">
                Clear all messages and start fresh
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetConversation}
              className="shrink-0 rounded-lg border border-[#E06B6B]/45 bg-[#2F1B1B] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#F5B5B5] transition-colors hover:bg-[#E06B6B] hover:text-[#15110C]"
            >
              Reset Chat
            </button>
          </div>
        </div>
      )}
      </div>
    </aside>
  );
};

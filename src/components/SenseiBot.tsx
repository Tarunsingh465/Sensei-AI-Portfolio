import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ROBOT_SPRITES, TOKENS } from '../data/glyphs';
import {
  LONG_DRAG_TARUN_COMPLAINTS,
  LONG_DRAG_TARUN_RELIEF_JOKES,
  SHORT_AI_RELIEF_JOKES,
  ShuffledJokeDeck,
} from '../data/robotReliefJokes';
import type { BotConfig } from '../types/profile';
import {
  loadSavedSoundLevel,
  playHappyClick,
  playHoverChirp,
  playReplyPop,
  playRobotSighRelief,
  playVolumePreview,
  saveSoundLevel,
  startRobotDragProtest,
  stopRobotDragProtest,
  unlockAudioOnGesture,
  type SoundLevel,
} from '../utils/chiptuneAudio';
import { triggerNeuronWave, triggerNeuronWaveFromEvent } from '../utils/neuronWave';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface SenseiBotProps {
  config: BotConfig;
  motionOn: boolean;
  isOpen: boolean;
  onSetOpen: (open: boolean) => void;
  externalPrompt: string | null;
  onConsumeExternalPrompt: () => void;
}

type SpriteFrame = keyof typeof ROBOT_SPRITES;

const SPRITE_COLORS: Record<string, string> = {
  K: TOKENS.ink,
  S: TOKENS.sakura,
  P: TOKENS.paper,
  B: TOKENS.blue,
  M: TOKENS.mint,
  C: TOKENS.tear,
};

const SOUND_LEVELS: { id: SoundLevel; label: string }[] = [
  { id: 'mute', label: 'Mute' },
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Med' },
  { id: 'high', label: 'High' },
];

const LONG_DRAG_TEASE_MS = 3_000;
const RELIEF_CLOUD_HOLD_MS = 4_000;

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const PixelRobotSprite: React.FC<{
  frame: SpriteFrame;
  size?: number;
  flipX?: boolean;
}> = ({ frame, size = 54, flipX = false }) => {
  const rows = ROBOT_SPRITES[frame];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{
        display: 'block',
        transform: flipX ? 'scaleX(-1)' : undefined,
      }}
    >
      {rows.map((row, y) =>
        row.split('').map((ch, x) => {
          const fill = SPRITE_COLORS[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
};

export const SenseiBot: React.FC<SenseiBotProps> = ({
  config,
  motionOn,
  isOpen,
  onSetOpen,
  externalPrompt,
  onConsumeExternalPrompt,
}) => {
  const [roamingEnabled, setRoamingEnabled] = useState(true);
  const [soundLevel, setSoundLevel] = useState<SoundLevel>(() => loadSavedSoundLevel());
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isCrying, setIsCrying] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const [spriteFrame, setSpriteFrame] = useState<SpriteFrame>('idle');
  const [facingLeft, setFacingLeft] = useState(false);
  const [thought, setThought] = useState<string>('');
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    const bottomClearance = window.innerWidth < 1024 ? 174 : 108;
    return {
      x: Math.max(112, window.innerWidth - 96),
      y: Math.max(96, window.innerHeight - bottomClearance),
    };
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: config.greeting,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isHoveredRef = useRef(isHovered);
  isHoveredRef.current = isHovered;
  const isDraggingRef = useRef(isDragging);
  isDraggingRef.current = isDragging;
  const soundLevelRef = useRef(soundLevel);
  soundLevelRef.current = soundLevel;
  const posRef = useRef(pos);
  posRef.current = pos;

  const dragMetaRef = useRef<{
    active: boolean;
    startedDrag: boolean;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    lastClientX: number;
  }>({
    active: false,
    startedDrag: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    origX: 0,
    origY: 0,
    lastClientX: 0,
  });
  const suppressClickRef = useRef(false);
  const shortReliefDeckRef = useRef<ShuffledJokeDeck>(new ShuffledJokeDeck(SHORT_AI_RELIEF_JOKES));
  const longComplaintDeckRef = useRef<ShuffledJokeDeck>(
    new ShuffledJokeDeck(LONG_DRAG_TARUN_COMPLAINTS)
  );
  const longReliefDeckRef = useRef<ShuffledJokeDeck>(
    new ShuffledJokeDeck(LONG_DRAG_TARUN_RELIEF_JOKES)
  );
  const longDragTriggeredRef = useRef(false);
  const longDragTimerRef = useRef<number | null>(null);
  const sniffleTimerRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<number | null>(null);
  const suppressTimerRef = useRef<number | null>(null);

  const isActuallyRoaming =
    motionOn && roamingEnabled && !isOpen && !isHovered && !isDragging && !isCrying;

  useEffect(() => {
    const unlock = () => unlockAudioOnGesture();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopRobotDragProtest();
      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
      if (longDragTimerRef.current) window.clearTimeout(longDragTimerRef.current);
      if (sniffleTimerRef.current) window.clearTimeout(sniffleTimerRef.current);
      if (suppressTimerRef.current) window.clearTimeout(suppressTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome' && prev[0].content !== config.greeting) {
        return [{ id: 'welcome', role: 'assistant', content: config.greeting }];
      }
      return prev;
    });
  }, [config.greeting]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onSetOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({
        behavior: streamingId ? 'auto' : motionOn ? 'smooth' : 'auto',
      });
    }
  }, [messages, isLoading, streamingId, isOpen, motionOn]);

  useEffect(() => {
    if (isOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  useEffect(() => {
    const clampToViewport = () => {
      const bottomClearance = window.innerWidth < 1024 ? 174 : 108;
      setPos((prev) => ({
        x: Math.min(Math.max(12, prev.x), Math.max(12, window.innerWidth - 88)),
        y: Math.min(Math.max(80, prev.y), Math.max(80, window.innerHeight - bottomClearance)),
      }));
    };
    clampToViewport();
    window.addEventListener('resize', clampToViewport, { passive: true });
    return () => window.removeEventListener('resize', clampToViewport);
  }, []);

  // Animate crying teardrops frame-by-frame whenever Sensei-AI is crying (>3s teasing drag)
  useEffect(() => {
    if (!isCrying) return;
    setSpriteFrame('cryingA');
    let toggle = false;
    const id = window.setInterval(() => {
      toggle = !toggle;
      setSpriteFrame(toggle ? 'cryingB' : 'cryingA');
    }, 260);
    return () => window.clearInterval(id);
  }, [isCrying]);

  useEffect(() => {
    if (isCrying) return;
    if (isDragging) {
      setSpriteFrame('dragged');
      return;
    }
    if (!isActuallyRoaming || typeof window === 'undefined') {
      setSpriteFrame(isHovered || isOpen ? 'happy' : 'idle');
      return;
    }
    if (window.innerWidth < 640) {
      setSpriteFrame('idle');
      return;
    }

    let rafId = 0;
    let walking = false;
    let pauseUntil = performance.now() + 2100;
    let targetX = posRef.current.x;
    let targetY = posRef.current.y;
    let lastTime = performance.now();
    let stepTick = 0;

    const pickNextPerimeterTarget = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const minX = 120;
      const maxX = Math.max(minX + 24, vw - 98);
      const bottomClearance = vw < 1024 ? 174 : 108;
      const bottomY = Math.max(100, vh - bottomClearance);
      const sideMinY = Math.max(110, vh * 0.5);

      const roll = Math.random();
      if (roll < 0.72) {
        targetX = minX + Math.random() * (maxX - minX);
        targetY = bottomY;
      } else {
        targetX = maxX;
        targetY = sideMinY + Math.random() * (bottomY - sideMinY);
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!walking) {
        if (now >= pauseUntil) {
          pickNextPerimeterTarget();
          walking = true;
        }
      } else {
        const cur = posRef.current;
        const dx = targetX - cur.x;
        const dy = targetY - cur.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 4) {
          walking = false;
          pauseUntil = now + 2600 + Math.random() * 2400;
          setSpriteFrame('idle');
        } else {
          const speed = 78;
          const step = Math.min(dist, speed * dt);
          const nx = cur.x + (dx / dist) * step;
          const ny = cur.y + (dy / dist) * step;
          setFacingLeft(dx < -2);
          posRef.current = { x: nx, y: ny };
          setPos({ x: nx, y: ny });

          stepTick += dt;
          if (stepTick > 0.22) {
            stepTick = 0;
            setSpriteFrame((prev) => (prev === 'walkA' ? 'walkB' : 'walkA'));
          }
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isActuallyRoaming, isHovered, isOpen, isDragging]);

  useEffect(() => {
    if (isOpen) {
      setThought('');
      return;
    }

    let thoughtIdx = 0;
    let blinkResetTimeout = 0;
    let thoughtClearTimeout = 0;

    const blinkInterval = window.setInterval(() => {
      if (!isHoveredRef.current && !isDraggingRef.current) {
        setSpriteFrame((cur) => (cur === 'idle' ? 'blink' : cur));
        blinkResetTimeout = window.setTimeout(() => {
          setSpriteFrame((cur) => (cur === 'blink' ? 'idle' : cur));
        }, 210);
      }
    }, 4200);

    const thoughtInterval = window.setInterval(() => {
      if (!isHoveredRef.current && !isDraggingRef.current && config.idleThoughts.length > 0) {
        const nextLine = config.idleThoughts[thoughtIdx % config.idleThoughts.length];
        thoughtIdx += 1;
        setThought(nextLine);
        thoughtClearTimeout = window.setTimeout(() => setThought(''), 3400);
      }
    }, 9500);

    return () => {
      window.clearInterval(blinkInterval);
      window.clearInterval(thoughtInterval);
      window.clearTimeout(blinkResetTimeout);
      window.clearTimeout(thoughtClearTimeout);
    };
  }, [isOpen, config.idleThoughts]);

  // Smooth Click-and-Drag Handlers with Funny AI Reactions
  const handleBotPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    unlockAudioOnGesture();
    dragMetaRef.current = {
      active: true,
      startedDrag: false,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      lastClientX: e.clientX,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleBotPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const dm = dragMetaRef.current;
    if (!dm.active || dm.pointerId !== e.pointerId) return;

    const dx = e.clientX - dm.startClientX;
    const dy = e.clientY - dm.startClientY;

    if (!dm.startedDrag && Math.hypot(dx, dy) >= 6) {
      dm.startedDrag = true;
      suppressClickRef.current = true;
      longDragTriggeredRef.current = false;
      setIsDragging(true);
      setIsCrying(false);
      setSpriteFrame('dragged');
      // No thought cloud during normal short drags (<3s) — only cute protesting robot sounds
      setCloudMessage('');
      if (reactionTimerRef.current) {
        window.clearTimeout(reactionTimerRef.current);
        reactionTimerRef.current = null;
      }
      if (sniffleTimerRef.current) {
        window.clearTimeout(sniffleTimerRef.current);
        sniffleTimerRef.current = null;
      }
      if (longDragTimerRef.current) {
        window.clearTimeout(longDragTimerRef.current);
      }
      // After 3 seconds of continuous dragging, trigger crying pixel sprite + Tarun complaint cloud
      longDragTimerRef.current = window.setTimeout(() => {
        if (!dragMetaRef.current.startedDrag) return;
        longDragTriggeredRef.current = true;
        setIsCrying(true);
        setCloudMessage(longComplaintDeckRef.current.next());
      }, LONG_DRAG_TEASE_MS);

      startRobotDragProtest(() => soundLevelRef.current);
    }

    if (dm.startedDrag) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const bottomPad = vw < 1024 ? 156 : 104;
      const nextX = Math.min(Math.max(10, dm.origX + dx), Math.max(10, vw - 84));
      const nextY = Math.min(Math.max(76, dm.origY + dy), Math.max(76, vh - bottomPad));
      if (Math.abs(e.clientX - dm.lastClientX) > 2) {
        setFacingLeft(e.clientX < dm.lastClientX);
        dm.lastClientX = e.clientX;
      }
      posRef.current = { x: nextX, y: nextY };
      setPos({ x: nextX, y: nextY });
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const dm = dragMetaRef.current;
    if (!dm.active || dm.pointerId !== e.pointerId) return;
    dm.active = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (dm.startedDrag) {
      dm.startedDrag = false;
      const wasLongDrag = longDragTriggeredRef.current;
      longDragTriggeredRef.current = false;
      if (longDragTimerRef.current) {
        window.clearTimeout(longDragTimerRef.current);
        longDragTimerRef.current = null;
      }

      setIsDragging(false);
      stopRobotDragProtest();
      playRobotSighRelief(soundLevelRef.current);
      triggerNeuronWave({
        x: Math.round(posRef.current.x + 33),
        y: Math.round(posRef.current.y + 33),
        variant: 'widget',
        accent: '#FF9AD5',
      });

      if (wasLongDrag) {
        // Keep crying sniffle briefly after long >3s tease, then dry tears into happy face
        setCloudMessage(longReliefDeckRef.current.next());
        if (sniffleTimerRef.current) window.clearTimeout(sniffleTimerRef.current);
        sniffleTimerRef.current = window.setTimeout(() => {
          setIsCrying(false);
          setSpriteFrame('happy');
        }, 1600);
      } else {
        setIsCrying(false);
        setSpriteFrame('happy');
        setCloudMessage(shortReliefDeckRef.current.next());
      }

      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
      // Display the fluffy thought cloud sigh-of-relief joke cleanly for 4 seconds
      reactionTimerRef.current = window.setTimeout(() => {
        setCloudMessage('');
        setIsCrying(false);
        setSpriteFrame((prev) =>
          prev === 'walkA' || prev === 'walkB'
            ? prev
            : isHoveredRef.current
              ? 'happy'
              : 'idle'
        );
      }, RELIEF_CLOUD_HOLD_MS);

      if (suppressTimerRef.current) window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
  };

  const handleSelectSoundLevel = (next: SoundLevel) => {
    setSoundLevel(next);
    saveSoundLevel(next);
    if (next !== 'mute') {
      playVolumePreview(next);
    }
  };

  const handleQuickCycleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const order: SoundLevel[] = ['mute', 'low', 'medium', 'high'];
    const idx = order.indexOf(soundLevel);
    const next = order[(idx + 1) % order.length];
    handleSelectSoundLevel(next);
  };

  const handleBotHover = () => {
    setIsHovered(true);
    if (!isDraggingRef.current) {
      playHoverChirp(soundLevelRef.current);
    }
  };

  const handleBotClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      return;
    }
    playHappyClick(soundLevelRef.current);
    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
    onSetOpen(true);
  };

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoading) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErrorMsg('');
      setLastFailedPrompt(null);

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      const assistantId = `a-${Date.now() + 1}`;

      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-4)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      try {
        const res = await fetch('/api/chat?stream=1', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
          }),
          signal: controller.signal,
        });

        const contentType = res.headers.get('content-type') || '';

        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          setErrorMsg(
            errData.error || 'Sensei-AI hit a snag reaching the server. Please retry.'
          );
          setLastFailedPrompt(trimmed);
          return;
        }

        if (contentType.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let assembled = '';
          let addedBubble = false;

          setStreamingId(assistantId);

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split('\n\n');
            buffer = events.pop() ?? '';

            for (const block of events) {
              const dataLine = block
                .split('\n')
                .find((line) => line.startsWith('data:'));
              if (!dataLine) continue;
              const rawJson = dataLine.slice(5).trim();
              if (!rawJson) continue;

              const payload = JSON.parse(rawJson) as {
                delta?: string;
                done?: boolean;
                error?: string;
              };

              if (payload.error) {
                setErrorMsg(payload.error);
                setLastFailedPrompt(trimmed);
                if (addedBubble && !assembled.trim()) {
                  setMessages((prev) => prev.filter((m) => m.id !== assistantId));
                }
                return;
              }

              if (payload.delta) {
                assembled += payload.delta;
                if (!addedBubble) {
                  addedBubble = true;
                  setMessages((prev) => [
                    ...prev,
                    { id: assistantId, role: 'assistant', content: assembled },
                  ]);
                } else {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId ? { ...m, content: assembled } : m
                    )
                  );
                }
              }
            }
          }

          if (!assembled.trim()) {
            setErrorMsg('Sensei-AI received an empty response. Please retry.');
            setLastFailedPrompt(trimmed);
          } else {
            playReplyPop(soundLevelRef.current);
          }
          return;
        }

        const data = (await res.json()) as { reply?: string; error?: string };
        if (!data.reply) {
          setErrorMsg(data.error || 'Sensei-AI received an empty response. Please retry.');
          setLastFailedPrompt(trimmed);
        } else {
          setMessages((prev) => [
            ...prev,
            { id: assistantId, role: 'assistant', content: data.reply! },
          ]);
          playReplyPop(soundLevelRef.current);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setErrorMsg('Connection interrupted. Please retry your question.');
        setLastFailedPrompt(trimmed);
      } finally {
        setIsLoading(false);
        setStreamingId(null);
      }
    },
    [isLoading, messages]
  );

  useEffect(() => {
    if (externalPrompt && isOpen) {
      const prompt = externalPrompt;
      onConsumeExternalPrompt();
      void sendMessage(prompt);
    }
  }, [externalPrompt, isOpen, onConsumeExternalPrompt, sendMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleResetChat = () => {
    abortRef.current?.abort();
    setIsLoading(false);
    setStreamingId(null);
    setMessages([{ id: 'welcome', role: 'assistant', content: config.greeting }]);
    setErrorMsg('');
    setLastFailedPrompt(null);
  };

  const soundShortLabel =
    soundLevel === 'mute'
      ? 'Muted'
      : soundLevel === 'low'
        ? 'Vol: Low'
        : soundLevel === 'medium'
          ? 'Vol: Med'
          : 'Vol: High';

  const idleBubbleText =
    isDragging || cloudMessage ? '' : isHovered ? `Chat or drag ${config.name}!` : thought;
  const showThoughtCloud = Boolean(cloudMessage);
  const alignCloudRight =
    pos.x > (typeof window !== 'undefined' ? window.innerWidth * 0.5 : 420);
  const placeCloudBelow = pos.y < 180;

  return (
    <div data-sensei-bot="true">
      {/* Draggable & Roaming Pixel Robot Trigger */}
      {!isOpen && (
        <div
          style={{
            transform: `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0)`,
          }}
          className="fixed top-0 left-0 z-[75] select-none will-change-transform"
        >
          {/* Seamless Fluffy Thought Cloud: 4s Sigh-of-Relief Jokes on Drop OR >3s Crying Tarun Complaint */}
          {showThoughtCloud ? (
            <div
              role="status"
              aria-live="polite"
              className={`pixel-reveal pointer-events-none absolute z-[78] w-max min-w-[188px] max-w-[min(264px,calc(100vw-24px))] ${
                alignCloudRight ? 'right-0' : 'left-0'
              } ${placeCloudBelow ? 'top-[100px]' : 'bottom-[86px]'}`}
            >
              {/* Trailing Thought Cloud Dots (when cloud flips below robot near top edge) */}
              {placeCloudBelow && (
                <div
                  aria-hidden="true"
                  className={`mb-2.5 flex flex-col gap-1.5 ${
                    alignCloudRight ? 'items-end pr-[26px]' : 'items-start pl-[26px]'
                  }`}
                >
                  <span
                    className={`block h-2 w-2 rounded-full border-2 ${
                      isCrying
                        ? 'border-[#5CC8FF] bg-[#0B1020] shadow-[1px_1px_0_#2370E8] dark:bg-[#131D38]'
                        : 'border-[var(--border-strong)] bg-[var(--surface)] shadow-[1px_1px_0_#FF9AD5]'
                    }`}
                  />
                  <span
                    className={`block h-3 w-3 rounded-full border-2 ${
                      isCrying
                        ? 'border-[#5CC8FF] bg-[#0B1020] shadow-[2px_2px_0_#2370E8] dark:bg-[#131D38]'
                        : 'border-[var(--border-strong)] bg-[var(--surface)] shadow-[2px_2px_0_#FF9AD5]'
                    }`}
                  />
                </div>
              )}

              {/* Seamless Two-Layer Fluffy Cloud (Zero intersecting inner borders) */}
              <div
                className={`relative mt-3 ${
                  isCrying
                    ? '[filter:drop-shadow(3px_3px_0_#2370E8)]'
                    : '[filter:drop-shadow(3px_3px_0_#FF9AD5)]'
                }`}
              >
                {/* Layer 1: Unified Outer Border Silhouette */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-[24px] ${
                    isCrying ? 'bg-[#5CC8FF]' : 'bg-[var(--border-strong)]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[10px] left-[13%] h-[24px] w-[38px] rounded-full ${
                    isCrying ? 'bg-[#5CC8FF]' : 'bg-[var(--border-strong)]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[15px] left-1/2 h-[32px] w-[58px] -translate-x-1/2 rounded-full ${
                    isCrying ? 'bg-[#5CC8FF]' : 'bg-[var(--border-strong)]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[10px] right-[13%] h-[24px] w-[38px] rounded-full ${
                    isCrying ? 'bg-[#5CC8FF]' : 'bg-[var(--border-strong)]'
                  }`}
                />

                {/* Layer 2: Seamless Inner Fill Masking Every Internal Seam */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-[2px] z-[1] rounded-[22px] ${
                    isCrying ? 'bg-[#0B1020] dark:bg-[#131D38]' : 'bg-[var(--surface)]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[8px] left-[calc(13%+2px)] z-[1] h-[20px] w-[34px] rounded-full ${
                    isCrying ? 'bg-[#0B1020] dark:bg-[#131D38]' : 'bg-[var(--surface)]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[13px] left-1/2 z-[1] h-[28px] w-[54px] -translate-x-1/2 rounded-full ${
                    isCrying ? 'bg-[#0B1020] dark:bg-[#131D38]' : 'bg-[var(--surface)]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[8px] right-[calc(13%+2px)] z-[1] h-[20px] w-[34px] rounded-full ${
                    isCrying ? 'bg-[#0B1020] dark:bg-[#131D38]' : 'bg-[var(--surface)]'
                  }`}
                />

                {/* Layer 3: Crisp Joke Copy */}
                <p
                  className={`relative z-10 px-4 py-3 text-left text-[13.5px] leading-snug font-bold whitespace-normal break-words ${
                    isCrying ? 'text-[#E6F4FF]' : 'text-[var(--ink)]'
                  }`}
                >
                  {cloudMessage}
                </p>
              </div>

              {/* Trailing Thought Cloud Dots Connecting Down to Robot */}
              {!placeCloudBelow && (
                <div
                  aria-hidden="true"
                  className={`mt-1.5 flex flex-col gap-1.5 ${
                    alignCloudRight ? 'items-end pr-[26px]' : 'items-start pl-[26px]'
                  }`}
                >
                  <span
                    className={`block h-3 w-3 rounded-full border-2 ${
                      isCrying
                        ? 'border-[#5CC8FF] bg-[#0B1020] shadow-[2px_2px_0_#2370E8] dark:bg-[#131D38]'
                        : 'border-[var(--border-strong)] bg-[var(--surface)] shadow-[2px_2px_0_#FF9AD5]'
                    }`}
                  />
                  <span
                    className={`block h-2 w-2 rounded-full border-2 ${
                      isCrying
                        ? 'border-[#5CC8FF] bg-[#0B1020] shadow-[1px_1px_0_#2370E8] dark:bg-[#131D38]'
                        : 'border-[var(--border-strong)] bg-[var(--surface)] shadow-[1px_1px_0_#FF9AD5]'
                    }`}
                  />
                </div>
              )}
            </div>
          ) : (
            idleBubbleText && (
              <div
                role="status"
                className={`pointer-events-none absolute max-w-[min(250px,calc(100vw-24px))] truncate whitespace-nowrap rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm font-bold text-[var(--ink)] shadow-[3px_3px_0_#FF9AD5] ${
                  alignCloudRight ? 'right-0' : 'left-0'
                } ${placeCloudBelow ? 'top-[100px]' : '-top-12'}`}
              >
                {idleBubbleText}
              </div>
            )
          )}

          <div className="relative flex flex-col items-end">
            <button
              type="button"
              onPointerDown={handleBotPointerDown}
              onPointerMove={handleBotPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onClick={handleBotClick}
              onMouseEnter={handleBotHover}
              onMouseLeave={() => setIsHovered(false)}
              aria-label={`Open or drag ${config.name}, Tarun's AI portfolio guide`}
              title="Click to chat, or drag me anywhere!"
              className={`group relative flex h-[64px] w-[64px] touch-none items-center justify-center rounded-2xl border-2 border-[var(--border-strong)] p-1.5 transition-transform duration-150 sm:h-[68px] sm:w-[68px] ${
                isCrying
                  ? 'scale-110 border-[#5CC8FF] bg-[#DBEAFE] shadow-[6px_6px_0_#2370E8] dark:bg-[#17284B]'
                  : isDragging
                    ? 'scale-110 bg-[#FFD6EE] shadow-[7px_7px_0_var(--shadow-ink)] dark:bg-[#35224A]'
                    : 'bg-[var(--surface)] shadow-[4px_4px_0_var(--shadow-ink)] hover:scale-105 hover:bg-[var(--sodium-soft)] hover:shadow-[4px_4px_0_#FF9AD5]'
              }`}
            >
              {/* Animated sparkling pixel teardrops overflowing while crying (>3s drag) */}
              {isCrying && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-1 top-5 h-2 w-2 animate-bounce rounded-xs bg-[#5CC8FF] shadow-[0_0_6px_#5CC8FF]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-1 top-6 h-2 w-2 animate-bounce rounded-xs bg-[#2370E8] shadow-[0_0_6px_#5CC8FF]"
                    style={{ animationDelay: '130ms' }}
                  />
                </>
              )}
              <div className={isDragging || isCrying ? 'bot-drag-wiggle' : roamingEnabled ? 'bot-bob' : ''}>
                <PixelRobotSprite frame={spriteFrame} size={46} flipX={facingLeft} />
              </div>
              <span className="sr-only">Chat with or drag {config.name}</span>
            </button>

            <button
              type="button"
              onClick={handleQuickCycleSound}
              aria-label={`Cycle Sensei-AI sound volume (currently ${soundLevel})`}
              title="Click to cycle sound: Mute / Low / Med / High"
              className="mt-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)] px-2 py-0.5 text-xs font-extrabold text-[#0B1020] shadow-[2px_2px_0_var(--shadow-ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--canvas)] dark:border-[var(--sakura)]"
            >
              {soundShortLabel}
            </button>
          </div>
        </div>
      )}

      {/* Sakura Pixel Chat Drawer — Dual-Theme Light & Indigo Night */}
      {isOpen && (
        <aside
          role="dialog"
          aria-label={`${config.name} portfolio assistant`}
          className="pixel-reveal fixed right-3 bottom-3 z-[85] flex h-[560px] max-h-[84vh] w-[calc(100vw-24px)] max-w-[430px] flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[6px_6px_0_var(--shadow-ink)] md:right-6 md:bottom-6"
        >
          {/* Dark Ink Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-[var(--surface-dark)] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  playHappyClick(soundLevel);
                  triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                }}
                onMouseEnter={() => playHoverChirp(soundLevel)}
                aria-label={`Boop ${config.name}`}
                title="Boop Sensei-AI"
                className="rounded-xl border-2 border-[var(--sakura)] bg-white p-1 transition-transform duration-150 hover:scale-105"
              >
                <PixelRobotSprite frame={isLoading ? 'walkA' : 'happy'} size={28} />
              </button>
              <div>
                <p className="font-display text-[16px] leading-tight font-semibold tracking-[-0.015em] text-white">
                  {config.name}
                </p>
                <p className="text-xs font-bold text-[var(--sakura)]">
                  Tarun&apos;s AI Guide
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={!roamingEnabled}
                onClick={() => setRoamingEnabled((r) => !r)}
                className="rounded-lg border border-[#3A5085] px-2.5 py-1 text-xs font-bold text-[#E6ECF9] transition-colors hover:border-[var(--sakura)] hover:text-[var(--sakura)]"
                title="Stop or resume Sensei-AI roaming"
              >
                {roamingEnabled ? 'Roam: On' : 'Stopped'}
              </button>
              <button
                type="button"
                onClick={handleResetChat}
                className="rounded-lg border border-[#3A5085] px-2.5 py-1 text-xs font-bold text-[#E6ECF9] transition-colors hover:border-[var(--sakura)] hover:text-[var(--sakura)]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => onSetOpen(false)}
                aria-label={`Close ${config.name} chat`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3A5085] text-sm font-bold text-[#E6ECF9] transition-colors hover:border-[var(--sakura)] hover:text-[var(--sakura)]"
              >
                ✕
              </button>
            </div>
          </div>

          {/* 8-Bit Sound Controls Bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 py-2">
            <span className="text-xs font-extrabold text-[var(--ink)]">8-Bit Sound</span>
            <div
              className="flex items-center gap-1"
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
                    onClick={() => handleSelectSoundLevel(lvl.id)}
                    className={`rounded-lg border-[1.5px] border-[var(--border-strong)] px-2.5 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--sakura)] hover:text-[#0B1020]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 space-y-3.5 overflow-y-auto bg-[var(--canvas)] p-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isLiveStreaming = msg.id === streamingId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-1 text-xs font-bold text-[var(--ink-muted)]">
                    {isUser ? 'You' : config.name}
                  </span>
                  <div
                    className={`max-w-[90%] rounded-2xl border-[1.5px] border-[var(--border-strong)] px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#0A0A0A] text-white shadow-[2px_2px_0_#FF9AD5] dark:border-[#FF9AD5] dark:bg-[#FF9AD5] dark:text-[#0B1020] dark:shadow-[2px_2px_0_#040712]'
                        : 'bg-[var(--surface)] text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)]'
                    }`}
                  >
                    {renderFormattedText(msg.content)}
                    {isLiveStreaming && (
                      <span
                        aria-hidden="true"
                        className="bot-thinking-sq ml-1 inline-block h-3.5 w-2 bg-[var(--sakura)] align-middle"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !isLoading && (
              <div className="pt-2">
                <p className="mb-2 text-xs font-extrabold text-[var(--rose)]">
                  Quick questions
                </p>
                <div className="flex flex-col gap-2">
                  {config.starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        playHoverChirp(soundLevel);
                        void sendMessage(prompt);
                      }}
                      className="rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && !streamingId && (
              <div className="flex flex-col items-start">
                <span className="mb-1 text-xs font-bold text-[var(--ink-muted)]">
                  {config.name}
                </span>
                <div
                  className="flex items-center gap-1.5 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3"
                  aria-label={`${config.name} is replying`}
                >
                  <span className="bot-thinking-sq inline-block h-2.5 w-2.5 border border-[var(--border-strong)] bg-[var(--sakura)]" />
                  <span
                    className="bot-thinking-sq inline-block h-2.5 w-2.5 bg-[var(--ink)]"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="bot-thinking-sq inline-block h-2.5 w-2.5 bg-[var(--blue)]"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[var(--coral)] bg-[var(--coral-soft)] p-3.5 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
              >
                <p className="font-bold">{errorMsg}</p>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt)}
                    className="mt-2 rounded-lg border border-[var(--coral)] bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[#991B1B] hover:bg-[#991B1B] hover:text-white dark:text-[#FCA5A5]"
                  >
                    Retry question
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t-2 border-[var(--border-strong)] bg-[var(--surface)] p-3"
          >
            <label htmlFor="sensei-bot-input" className="sr-only">
              Ask {config.name} a question about Tarun
            </label>
            <input
              ref={inputRef}
              id="sensei-bot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              maxLength={600}
              placeholder="Ask about Tarun, CS/AI, anime, or Japan..."
              className="h-11 flex-1 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--sakura)]"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="btn-pink btn-sm shrink-0"
            >
              Send
            </button>
          </form>
        </aside>
      )}
    </div>
  );
};

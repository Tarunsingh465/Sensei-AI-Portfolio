import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CertificationItem,
  ExperienceItem,
  FeaturedProject,
  ProfileMeta,
  SkillTier,
} from '../types/profile';
import { triggerNeuronWave, triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';
import { PixelSakuraBranch, SakuraFallCanvas } from './SakuraArt';
import {
  PixelEnvelopeSprite,
  ToriiEnvelopeFlightOverlay,
  type EnvelopeFlightRequest,
} from './ToriiEnvelopeFlight';

interface ResumeContactProps {
  meta: ProfileMeta;
  experience?: ExperienceItem[];
  featuredProjects?: FeaturedProject[];
  certifications?: CertificationItem[];
  skillTiers?: SkillTier[];
  motionOn?: boolean;
  isDark?: boolean;
}

interface ContactApiResponse {
  ok?: boolean;
  delivered?: boolean;
  deliveryMethod?: string;
  canTryBrowserRelay?: boolean;
  recipient?: string;
  needsActivation?: boolean;
  id?: string;
  message?: string;
  error?: string;
}

const TOPIC_OPTIONS = [
  'AI / Data Science Opportunity',
  'Generative AI / RAG Project',
  'FastAPI & Backend Engineering',
  'Research & Collaborations',
] as const;

/**
 * Tiny Pixelated Sakura Blossom Stamp for Hanko Seal & Letter Corner
 */
const PixelSakuraSealGlyph: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 10 10"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect x={4} y={1} width={2} height={2} fill="#FFF8F2" />
    <rect x={1} y={4} width={2} height={2} fill="#FFF8F2" />
    <rect x={7} y={4} width={2} height={2} fill="#FFF8F2" />
    <rect x={2} y={7} width={2} height={2} fill="#FFE2F2" />
    <rect x={6} y={7} width={2} height={2} fill="#FFE2F2" />
    <rect x={4} y={4} width={2} height={2} fill="#FDE68A" />
  </svg>
);

const DownloadTrayIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="btn-resume-download-icon shrink-0"
  >
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

const CheckIcon: React.FC = () => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="shrink-0"
  >
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const ChevronIcon: React.FC<{ open: boolean }> = ({ open }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const ResumeContact: React.FC<ResumeContactProps> = ({
  meta,
  experience = [],
  featuredProjects = [],
  certifications = [],
  skillTiers = [],
  motionOn,
  isDark,
}) => {
  // Interactive Japanese Envelope open/fold state
  const [isEnvelopeOpen, setIsEnvelopeOpen] = useState(false);

  // Composer form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPIC_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  // Instant Polish + Undo states (no multi-click confirmation gate)
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState('');
  const [justPolished, setJustPolished] = useState(false);
  const [originalBeforePolish, setOriginalBeforePolish] = useState<string | null>(null);

  // Submission + Preserved Torii Envelope Flight Scene States
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fallbackMailtoUrl, setFallbackMailtoUrl] = useState<string | null>(null);
  const [activeFlight, setActiveFlight] = useState<EnvelopeFlightRequest | null>(null);

  // Resume Dossier fold-out preview & download confirmation state
  const [isHighlightsOpen, setIsHighlightsOpen] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);

  const sendBtnRef = useRef<HTMLButtonElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);
  const flightSeqRef = useRef(0);
  const polishGlowTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (polishGlowTimerRef.current !== null) {
        window.clearTimeout(polishGlowTimerRef.current);
      }
    };
  }, []);

  const resolvedMotion =
    typeof motionOn === 'boolean'
      ? motionOn
      : typeof document !== 'undefined' &&
        document.documentElement.classList.contains('motion-on');

  const resolvedDark =
    typeof isDark === 'boolean'
      ? isDark
      : typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');

  // Verified Resume Highlights (strictly excludes education CGPA)
  const roleHighlights = useMemo(
    () => experience.filter((item) => item.category === 'experience').slice(0, 2),
    [experience]
  );

  const buildHighlights = useMemo(() => featuredProjects.slice(0, 3), [featuredProjects]);

  const certHighlights = useMemo(() => certifications.slice(0, 3), [certifications]);

  const coreToolsList = useMemo(() => {
    const picked: string[] = [];
    const seen = new Set<string>();
    for (const tier of skillTiers) {
      if (tier.id !== 'primary' && tier.id !== 'supporting') continue;
      for (const cat of tier.categories) {
        for (const group of cat.groups) {
          if (
            group.heading === 'Frameworks' ||
            group.heading === 'Tools' ||
            group.heading === 'Libraries' ||
            group.heading === 'Backend Engineering' ||
            group.heading === 'Engineering Tools'
          ) {
            for (const item of group.items) {
              const key = item.toLowerCase();
              if (!seen.has(key)) {
                seen.add(key);
                picked.push(item);
              }
              if (picked.length >= 10) return picked;
            }
          }
        }
      }
    }
    return picked;
  }, [skillTiers]);

  const buildMailtoHref = (
    senderName: string,
    senderEmail: string,
    selectedTopic: string,
    bodyText: string
  ): string => {
    const subject = encodeURIComponent(
      `[Portfolio] ${selectedTopic} — ${senderName || 'Visitor'}`
    );
    const body = encodeURIComponent(
      `${bodyText}\n\n—\nFrom: ${senderName} (${senderEmail})`
    );
    return `mailto:${meta.email}?subject=${subject}&body=${body}`;
  };

  const handleOpenEnvelope = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    setIsEnvelopeOpen(true);
    window.setTimeout(() => {
      if (!name.trim()) {
        nameInputRef.current?.focus({ preventScroll: true });
      } else {
        messageInputRef.current?.focus({ preventScroll: true });
      }
    }, 320);
  };

  const handleFoldEnvelope = () => {
    setIsEnvelopeOpen(false);
    setPolishError('');
  };

  // Instant in-place AI Polish with Undo option
  const handleInstantPolish = async (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    const draft = message.trim();
    setPolishError('');

    if (draft.length < 3) {
      setPolishError('Write a quick note first, then click Polish.');
      messageInputRef.current?.focus();
      return;
    }

    const previousText = message;
    setPolishing(true);
    try {
      const res = await fetch('/api/contact/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft,
          topic,
          name: name.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        polished?: string;
        error?: string;
      };
      if (!res.ok || !data.polished) {
        setPolishError(
          data.error || 'Could not polish right now. Your original draft is safe.'
        );
      } else {
        setOriginalBeforePolish(previousText);
        setMessage(data.polished);
        setJustPolished(true);
        if (polishGlowTimerRef.current !== null) {
          window.clearTimeout(polishGlowTimerRef.current);
        }
        polishGlowTimerRef.current = window.setTimeout(() => {
          setJustPolished(false);
        }, 850);
        triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
      }
    } catch {
      setPolishError(
        'Could not reach the polish service right now. Your draft is unchanged.'
      );
    } finally {
      setPolishing(false);
    }
  };

  const handleUndoPolish = () => {
    if (originalBeforePolish === null) return;
    setMessage(originalBeforePolish);
    setOriginalBeforePolish(null);
    setPolishError('');
    messageInputRef.current?.focus();
  };

  const handleDownloadClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
    setJustDownloaded(true);
    window.setTimeout(() => setJustDownloaded(false), 2400);
  };

  // Exact preserved curved pixelated envelope flight to header Torii Gate
  const launchEnvelopeToTorii = (): Promise<void> => {
    const rect = sendBtnRef.current?.getBoundingClientRect();
    const startX = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.55;
    const startY = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.78;
    const id = ++flightSeqRef.current;

    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      setActiveFlight({
        id,
        startX,
        startY,
        motionOn: resolvedMotion,
        onArrive: settle,
        onComplete: () => {
          settle();
          setActiveFlight((prev) => (prev?.id === id ? null : prev));
        },
      });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setFallbackMailtoUrl(null);
    setPolishError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      nameInputRef.current?.focus();
      return;
    }
    if (
      !/^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]{2,}$/.test(
        cleanEmail
      )
    ) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 10) {
      setErrorMsg('Please write a message of at least 10 characters.');
      messageInputRef.current?.focus();
      return;
    }

    setSubmitting(true);

    // Run preserved curved pixelated envelope flight in sync with network dispatch
    const flightPromise = launchEnvelopeToTorii();

    const dispatchPromise = (async () => {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          topic,
          message: cleanMessage,
          website: honeypot,
        }),
      });
      const data = (await res.json()) as ContactApiResponse;
      return { ok: res.ok, data };
    })();

    try {
      const [networkResult] = await Promise.all([dispatchPromise, flightPromise]);
      const { ok, data } = networkResult;

      if (!ok) {
        setErrorMsg(data.error || 'Could not send inquiry. Please try again.');
      } else if (data.delivered === false) {
        const targetEmail = data.recipient || meta.email;
        let browserDelivered = false;
        let needsActivation = false;

        if (data.canTryBrowserRelay !== false) {
          const relayController = new AbortController();
          const relayTimer = window.setTimeout(() => relayController.abort(), 25_000);
          try {
            const fsRes = await fetch(
              `https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: 'application/json',
                },
                body: JSON.stringify({
                  name: cleanName,
                  email: cleanEmail,
                  _replyto: cleanEmail,
                  _subject: `[Portfolio] ${topic} — from ${cleanName}`,
                  _template: 'table',
                  _captcha: 'false',
                  topic,
                  inquiry_id:
                    data.id || `INQ-${Date.now().toString(36).toUpperCase()}`,
                  message: cleanMessage,
                }),
                signal: relayController.signal,
              }
            );
            window.clearTimeout(relayTimer);
            if (fsRes.ok) {
              const fsPayload = (await fsRes.json().catch(() => ({}))) as {
                success?: string | boolean;
                message?: string;
              };
              const msgLower = String(fsPayload.message ?? '').toLowerCase();
              needsActivation =
                msgLower.includes('activate') || msgLower.includes('confirm');
              if (
                fsPayload.success === true ||
                fsPayload.success === 'true' ||
                needsActivation
              ) {
                browserDelivered = true;
              }
            }
          } catch {
            window.clearTimeout(relayTimer);
          }
        }

        if (browserDelivered) {
          const refId = data.id ? ` (${data.id})` : '';
          const activationNote = needsActivation
            ? ` Note for ${meta.shortName}: check ${targetEmail} once (including Spam) to confirm FormSubmit activation so future letters arrive automatically.`
            : '';
          setSuccessMsg(
            `Letter delivered through the Torii Gate to ${targetEmail}${refId}. ${meta.shortName} can reply directly to ${cleanEmail}.${activationNote}`
          );
          triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
          setName('');
          setEmail('');
          setMessage('');
          setOriginalBeforePolish(null);
        } else {
          setSuccessMsg(
            data.message ||
              `Your letter was validated. Tap below to send it directly to ${targetEmail}.`
          );
          setFallbackMailtoUrl(
            buildMailtoHref(cleanName, cleanEmail, topic, cleanMessage)
          );
        }
      } else {
        setSuccessMsg(
          data.message ||
            `Letter delivered through the Torii Gate to ${meta.email}. Thank you!`
        );
        triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
        setName('');
        setEmail('');
        setMessage('');
        setOriginalBeforePolish(null);
      }
    } catch {
      await flightPromise.catch(() => {});
      setErrorMsg(
        'Network error reaching the server. You can still send your message via your email app.'
      );
      setFallbackMailtoUrl(
        buildMailtoHref(cleanName, cleanEmail, topic, cleanMessage)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const charCountLabel = useMemo(() => `${message.length} / 2000`, [message.length]);

  return (
    <section id="contact" className="connect-twilight-canvas studio-sec pb-16 lg:pb-24">
      {/* Subtle Twilight Sakura Petal Atmosphere */}
      <SakuraFallCanvas
        active={resolvedMotion}
        density="hero"
        darkBg={resolvedDark}
        className="opacity-45"
      />

      {/* Corner Pixelated Sakura Blossom Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-2 z-0 opacity-25 dark:opacity-35 sm:right-8"
      >
        <PixelSakuraBranch
          flipX
          darkBg={resolvedDark}
          className="h-20 w-36 sm:h-28 sm:w-48"
        />
      </div>

      {/* Preserved Viewport-Fixed Pixel Envelope Flight Portal */}
      <ToriiEnvelopeFlightOverlay flight={activeFlight} />

      <div className="studio-wrap relative z-10">
        {/* Centered Header */}
        <div className="mx-auto max-w-[820px]">
          <HeroChapterHeader
            english="CONNECT"
            kanji="縁"
            number="06"
            meaning="Bond"
            className="mb-5 sm:mb-6"
          />

          <div className="text-center">
            <h2 className="t-h1 text-[var(--ink)]">
              Send a Letter or Grab{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                My Resume
              </em>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[var(--ink-muted)] sm:text-[17.5px]">
              Open the sealed Japanese envelope below to write a note straight through the Torii Gate, or explore a quick preview of {meta.shortName}&apos;s engineering resume.
            </p>
          </div>

          {/* =================================================================
              SYMMETRIC VERTICAL STACK:
              1) WIDE INTERACTIVE JAPANESE ENVELOPE -> WASHI LETTER
              2) MATCHING-WIDTH RESUME DOSSIER WITH FOLD-OUT HIGHLIGHTS (NO CGPA)
             ================================================================= */}
          <div className="mt-10 flex flex-col gap-8">
            {/* 1. JAPANESE-STYLE INTERACTIVE ENVELOPE & LETTER */}
            <div className="jp-envelope-shell w-full">
              {!isEnvelopeOpen ? (
                <button
                  type="button"
                  onClick={handleOpenEnvelope}
                  aria-expanded="false"
                  aria-label="Open Japanese envelope to send a message"
                  className="jp-envelope-closed group px-6 py-12 text-center"
                >
                  {/* Fold Geometry Layers */}
                  <span aria-hidden="true" className="jp-envelope-flap" />
                  <span aria-hidden="true" className="jp-envelope-pocket" />
                  <span aria-hidden="true" className="jp-mizuhiki-line" />

                  {/* Subtle Vertical Japanese Stationery Mark on Left Edge */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-7 left-5 z-10 hidden select-none flex-col items-center gap-1 font-serif text-lg tracking-[0.28em] text-[#9D1763]/45 sm:flex dark:text-[#FF9AD5]/42"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    手紙
                  </span>

                  {/* Subtle Airmail Stamp Corner Mark on Right Edge */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-5 right-5 z-10 hidden flex-col items-center justify-center rounded-md border border-[#9D1763]/35 bg-white/70 px-2.5 py-2 sm:flex dark:border-[#F5C76B]/40 dark:bg-[#1A0D24]/75"
                  >
                    <PixelSakuraSealGlyph size={18} />
                    <span className="font-mono-num mt-1 text-[9px] font-extrabold tracking-[0.14em] text-[#9D1763] uppercase dark:text-[#F5C76B]">
                      Air Mail
                    </span>
                  </span>

                  {/* Centered Hanko Seal + Heading */}
                  <div className="relative z-10 flex flex-col items-center gap-4 pt-3">
                    <span className="jp-hanko-seal">
                      <PixelSakuraSealGlyph size={28} />
                    </span>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.45rem]">
                        Send Message
                      </h3>
                      <p className="text-sm font-medium tracking-wide text-[#5C3A52] dark:text-[#E8CDE2]">
                        {message.trim()
                          ? 'Draft saved inside · Click envelope to continue writing'
                          : `To ${meta.displayName} · Click envelope to open`}
                      </p>
                    </div>
                  </div>
                </button>
              ) : (
                <CursorGlow
                  radius={520}
                  glowColor="rgba(255, 138, 210, 0.16)"
                  className="jp-washi-letter p-6 pl-9 sm:p-9 sm:pl-12"
                >
                  {/* Top Vermilion-Sakura Hairline */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#9D1763] via-[#F5C76B] to-[#FF8AD2]"
                  />

                  {/* Subtle Corner Sakura Watermark */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -right-3 opacity-[0.10] dark:opacity-[0.14]"
                  >
                    <PixelSakuraBranch flipX darkBg={resolvedDark} className="h-24 w-40" />
                  </div>

                  <div className="relative z-10">
                    {/* English Letter Header inside Japanese Washi Stationery */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#9D1763]/16 pb-4 dark:border-[#FF8AD2]/20">
                      <div>
                        <p className="font-mono-num text-[11px] font-extrabold tracking-[0.16em] text-[#9D1763] uppercase dark:text-[#F5C76B]">
                          Washi Correspondence · Direct to Torii Gate
                        </p>
                        <h3 className="font-display mt-1 text-[1.75rem] leading-tight font-semibold italic tracking-[-0.015em] sm:text-[2rem]">
                          Dear {meta.shortName},
                        </h3>
                        <p className="mt-1 text-xs font-medium text-[#5A3E5C] dark:text-[#DEC5DF]">
                          Delivered to {meta.email}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleFoldEnvelope}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#9D1763]/28 bg-white/75 px-3.5 py-2 text-xs font-bold text-[#5C1A42] transition-colors hover:border-[#9D1763] hover:bg-white dark:border-[#FF9AD5]/32 dark:bg-[#160B22]/80 dark:text-[#FDE4F4] dark:hover:border-[#F5C76B]"
                      >
                        <span>Fold Envelope</span>
                      </button>
                    </div>

                    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                      {/* Hidden Honeypot Field for Bot Protection */}
                      <div className="sr-only" aria-hidden="true">
                        <label htmlFor="contact-website">Leave this blank</label>
                        <input
                          id="contact-website"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypot}
                          onChange={(e) => setHoneypot(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="contact-name"
                            className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A5C] uppercase dark:text-[#F4CBE5]"
                          >
                            Your Name
                          </label>
                          <input
                            ref={nameInputRef}
                            id="contact-name"
                            type="text"
                            required
                            maxLength={100}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Alex Rivera"
                            className="connect-input h-12 px-4"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="contact-email"
                            className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A5C] uppercase dark:text-[#F4CBE5]"
                          >
                            Email Address
                          </label>
                          <input
                            id="contact-email"
                            type="email"
                            required
                            maxLength={160}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="alex@company.com"
                            className="connect-input h-12 px-4"
                          />
                        </div>
                      </div>

                      {/* Clickable Topic Chips */}
                      <div className="flex flex-col gap-2">
                        <span className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A5C] uppercase dark:text-[#F4CBE5]">
                          Topic
                        </span>
                        <div
                          role="group"
                          aria-label="Conversation topic"
                          className="flex flex-wrap gap-2"
                        >
                          {TOPIC_OPTIONS.map((opt) => {
                            const isActive = topic === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                data-active={isActive ? 'true' : 'false'}
                                aria-pressed={isActive}
                                onClick={(e) => {
                                  triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                                  setTopic(opt);
                                }}
                                className="connect-topic-chip"
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Message Box with Ruled Washi Lines + Bottom-Right Instant Polish & Undo */}
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="contact-message"
                          className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A5C] uppercase dark:text-[#F4CBE5]"
                        >
                          Message
                        </label>

                        <div
                          data-polished={justPolished ? 'true' : 'false'}
                          className="jp-message-shell"
                        >
                          <textarea
                            ref={messageInputRef}
                            id="contact-message"
                            rows={5}
                            required
                            maxLength={2000}
                            value={message}
                            onChange={(e) => {
                              setMessage(e.target.value);
                              if (polishError) setPolishError('');
                            }}
                            placeholder={`Write your message for ${meta.shortName}...`}
                            className="jp-ruled-textarea px-4 pt-3 pb-2"
                          />

                          {/* Bottom bar inside message box: char count left, Undo + Polish right */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#9D1763]/12 px-3.5 py-2.5 dark:border-[#FF9AD5]/16">
                            <span className="font-mono-num tabular-nums text-[11px] font-bold text-[#6A4A6B] dark:text-[#D5B8D8]">
                              {charCountLabel}
                            </span>

                            <div className="ml-auto flex items-center gap-2">
                              {originalBeforePolish !== null && (
                                <button
                                  type="button"
                                  onClick={handleUndoPolish}
                                  disabled={polishing || submitting}
                                  className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[#9D1763]/30 bg-white/85 px-3 text-xs font-bold text-[#6A1647] transition-colors hover:border-[#9D1763] hover:bg-white dark:border-[#FF9AD5]/36 dark:bg-[#231233] dark:text-[#FCE7F3] dark:hover:border-[#F5C76B]"
                                >
                                  Undo
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={(e) => void handleInstantPolish(e)}
                                disabled={polishing || submitting}
                                aria-label="Polish message"
                                className="btn-polish-crisp btn-shimmer-sweep touch-manipulation"
                              >
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 16 16"
                                  fill="currentColor"
                                  aria-hidden="true"
                                  className={polishing ? 'animate-spin' : ''}
                                >
                                  <path d="M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6L8 1z" />
                                </svg>
                                <span>{polishing ? 'Polishing…' : 'Polish'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {polishError && (
                        <div
                          role="alert"
                          className="rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] px-4 py-2.5 text-sm font-semibold text-[#991B1B] dark:border-[#F87171]/45 dark:bg-[#351923] dark:text-[#FCA5A5]"
                        >
                          {polishError}
                        </div>
                      )}

                      {errorMsg && (
                        <div
                          role="alert"
                          className="rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] px-4 py-3 text-[15px] font-semibold text-[#991B1B] dark:border-[#F87171]/45 dark:bg-[#351923] dark:text-[#FCA5A5]"
                        >
                          {errorMsg}
                        </div>
                      )}

                      {successMsg && (
                        <div
                          role="status"
                          className="pixel-reveal rounded-xl border border-[#0F766E]/40 bg-[#ECFDF5] px-4 py-3 text-[15px] font-semibold text-[#065F46] dark:border-[#34D399]/48 dark:bg-[#0F2B2C] dark:text-[#6EE7B7]"
                        >
                          {successMsg}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <p className="font-display text-sm italic text-[#5C3A5C] dark:text-[#DEC5DF]">
                          Warm regards, {name.trim() || 'a visitor'}
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                          {fallbackMailtoUrl && (
                            <a href={fallbackMailtoUrl} className="btn-gold-glow shape-petal">
                              Open in Email App ↗
                            </a>
                          )}

                          <button
                            ref={sendBtnRef}
                            type="submit"
                            disabled={submitting || polishing}
                            className="btn-primary shape-petal btn-shimmer-sweep min-h-[48px] px-7 py-2.5 text-[15px]"
                          >
                            <PixelEnvelopeSprite size={20} className="shrink-0" />
                            <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </CursorGlow>
              )}
            </div>

            {/* 2. SYMMETRIC REDESIGNED RESUME DOSSIER CARD (NO CGPA) */}
            <CursorGlow
              radius={480}
              glowColor="rgba(245, 199, 107, 0.22)"
              className="connect-card-resume w-full p-6 sm:p-8"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#B47B24] via-[#F5C76B] to-[#C82B6B]"
              />

              <div className="relative z-10">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="max-w-xl">
                    <p className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#9A5B13] uppercase dark:text-[#F5C76B]">
                      Official Resume · Class of {meta.graduationYear}
                    </p>
                    <h3 className="font-display mt-1.5 text-[1.6rem] leading-snug font-semibold tracking-[-0.018em] sm:text-[1.85rem]">
                      {meta.shortName}&apos;s Engineering Resume
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#46311F] dark:text-[#EAD8BE]">
                      One-page PDF summarizing AI/ML internships, production RAG architectures, deep learning projects, and verified technical credentials.
                    </p>
                  </div>

                  {/* Clean Minimal Document Folio Mark (Replaces CGPA Box) */}
                  <div className="hidden shrink-0 flex-col items-center justify-center rounded-xl border border-[#B47B24]/38 bg-white/65 px-4 py-3 text-center sm:flex dark:border-[#F5C76B]/40 dark:bg-[#1A110C]/75">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="text-[#9A5B13] dark:text-[#F5C76B]"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                      <path d="M8 13h8" />
                      <path d="M8 17h5" />
                    </svg>
                    <span className="font-mono-num mt-1.5 text-[10px] font-extrabold tracking-[0.12em] text-[#7D4910] uppercase dark:text-[#FDE68A]">
                      PDF · 1 Page
                    </span>
                  </div>
                </div>

                {/* Redesigned Download CTA + View in Tab + Fold-Out Highlights Toggle */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={meta.resumeUrl}
                    download={meta.resumeFilename}
                    onClick={handleDownloadClick}
                    className="btn-resume-download"
                  >
                    {justDownloaded ? <CheckIcon /> : <DownloadTrayIcon />}
                    <span>
                      {justDownloaded
                        ? 'Resume Downloaded'
                        : `Download ${meta.shortName}'s Resume`}
                    </span>
                  </a>

                  <a
                    href={meta.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold-glow shape-petal min-h-[48px] px-5"
                  >
                    Open in New Tab ↗
                  </a>

                  <button
                    type="button"
                    aria-expanded={isHighlightsOpen}
                    aria-controls="resume-highlights-panel"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
                      setIsHighlightsOpen((prev) => !prev);
                    }}
                    className="ml-auto inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border border-[#9A5B13]/36 bg-white/70 px-4 py-2 text-sm font-bold text-[#462B0F] transition-colors hover:border-[#9A5B13] hover:bg-white dark:border-[#F5C76B]/38 dark:bg-[#1E140E]/75 dark:text-[#FDE68A] dark:hover:border-[#FDE68A]"
                  >
                    <span>
                      {isHighlightsOpen ? 'Hide Highlights' : 'Preview Highlights'}
                    </span>
                    <ChevronIcon open={isHighlightsOpen} />
                  </button>
                </div>

                {/* Fold-Out Verified Highlights Preview Inside Resume Card */}
                <div
                  id="resume-highlights-panel"
                  data-open={isHighlightsOpen ? 'true' : 'false'}
                  className="resume-foldout-grid"
                >
                  <div className="resume-foldout-inner">
                    <div className="mt-6 grid grid-cols-1 gap-3.5 border-t border-[#9A5B13]/20 pt-5 sm:grid-cols-2 dark:border-[#F5C76B]/22">
                      {/* Experience Highlights */}
                      <div className="resume-foldout-item">
                        <p className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#9A5B13] uppercase dark:text-[#F5C76B]">
                          Experience
                        </p>
                        <ul className="mt-2.5 space-y-2.5">
                          {roleHighlights.map((item) => (
                            <li key={item.id} className="text-sm leading-snug">
                              <span className="block font-bold text-[#24180E] dark:text-[#FFF8EB]">
                                {item.title}
                              </span>
                              <span className="block text-xs font-medium text-[#6B4A2E] dark:text-[#DEC6A6]">
                                {item.org} · {item.period}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Flagship Builds */}
                      <div className="resume-foldout-item">
                        <p className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#9A5B13] uppercase dark:text-[#F5C76B]">
                          Flagship Builds
                        </p>
                        <ul className="mt-2.5 space-y-2.5">
                          {buildHighlights.map((proj) => (
                            <li key={proj.id} className="text-sm leading-snug">
                              <span className="block font-bold text-[#24180E] dark:text-[#FFF8EB]">
                                {proj.title.split('—')[0].trim()}
                              </span>
                              <span className="block text-xs font-medium text-[#6B4A2E] dark:text-[#DEC6A6]">
                                {proj.category}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Core Technical Stack */}
                      <div className="resume-foldout-item">
                        <p className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#9A5B13] uppercase dark:text-[#F5C76B]">
                          Core Tools &amp; Stack
                        </p>
                        <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#3B2818] dark:text-[#F2E2C9]">
                          {coreToolsList.join(' · ')}
                        </p>
                      </div>

                      {/* Verified Certifications */}
                      <div className="resume-foldout-item">
                        <p className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#9A5B13] uppercase dark:text-[#F5C76B]">
                          Certifications &amp; Highlights
                        </p>
                        <ul className="mt-2.5 space-y-2">
                          {certHighlights.map((cert) => (
                            <li key={cert.id} className="text-sm leading-snug">
                              <span className="block font-bold text-[#24180E] dark:text-[#FFF8EB]">
                                {cert.title}
                              </span>
                              <span className="block text-xs font-medium text-[#6B4A2E] dark:text-[#DEC6A6]">
                                {cert.org}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CursorGlow>
          </div>
        </div>
      </div>
    </section>
  );
};

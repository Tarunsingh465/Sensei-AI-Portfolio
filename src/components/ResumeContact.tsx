import React, { useMemo, useRef, useState } from 'react';
import type { ProfileMeta } from '../types/profile';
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
 * Tiny Pixelated Sakura Wax Postmark Emblem for Card Corners
 */
const PixelPostmarkSeal: React.FC = () => (
  <svg
    width="42"
    height="42"
    viewBox="0 0 12 12"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[0_3px_8px_rgba(184,37,122,0.28)]"
  >
    <rect x={3} y={0} width={6} height={1} fill="#F5C76B" />
    <rect x={1} y={1} width={10} height={1} fill="#F5C76B" />
    <rect x={0} y={2} width={12} height={8} fill="#9D1763" />
    <rect x={1} y={10} width={10} height={1} fill="#F5C76B" />
    <rect x={3} y={11} width={6} height={1} fill="#F5C76B" />
    <rect x={2} y={2} width={8} height={8} fill="#C82B86" />
    {/* Crisp pixel blossom inside seal */}
    <rect x={5} y={3} width={2} height={1} fill="#FFFDF8" />
    <rect x={3} y={5} width={2} height={2} fill="#FFFDF8" />
    <rect x={7} y={5} width={2} height={2} fill="#FFFDF8" />
    <rect x={5} y={8} width={2} height={1} fill="#FFFDF8" />
    <rect x={5} y={5} width={2} height={2} fill="#FDE68A" />
  </svg>
);

export const ResumeContact: React.FC<ResumeContactProps> = ({
  meta,
  motionOn,
  isDark,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPIC_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  // Consent-first AI polish states (only polishes what the visitor already typed, after asking Yes/No)
  const [confirmPolish, setConfirmPolish] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState('');
  const [polishedPreview, setPolishedPreview] = useState<string | null>(null);
  const [originalBeforePolish, setOriginalBeforePolish] = useState<string | null>(null);

  // Submission + Torii Envelope Flight Scene States
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fallbackMailtoUrl, setFallbackMailtoUrl] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [activeFlight, setActiveFlight] = useState<EnvelopeFlightRequest | null>(null);

  const sendBtnRef = useRef<HTMLButtonElement | null>(null);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);
  const flightSeqRef = useRef(0);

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

  const trimmedDraft = message.trim();
  const isDraftReadyForPolish = trimmedDraft.length >= 10;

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

  const handleCopyEmail = async (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
    try {
      await navigator.clipboard?.writeText(meta.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const handleRequestPolishPrompt = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    setPolishError('');
    setPolishedPreview(null);
    if (!isDraftReadyForPolish) {
      setPolishError(
        'Write at least a short draft (10+ characters) first, then Sensei-AI can refine your phrasing.'
      );
      messageInputRef.current?.focus();
      return;
    }
    setConfirmPolish(true);
  };

  const handleConfirmPolishYes = async () => {
    setConfirmPolish(false);
    setPolishError('');
    setPolishing(true);
    try {
      const res = await fetch('/api/contact/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: trimmedDraft,
          topic,
          name: name.trim(),
        }),
      });
      const data = (await res.json()) as { polished?: string; error?: string };
      if (!res.ok || !data.polished) {
        setPolishError(
          data.error || 'Could not polish your draft right now. Your text is unchanged.'
        );
      } else {
        setPolishedPreview(data.polished);
        triggerNeuronWave({ variant: 'widget', accent: '#FF9AD5' });
      }
    } catch {
      setPolishError(
        'Could not reach Sensei-AI right now. Your original draft is still ready to send.'
      );
    } finally {
      setPolishing(false);
    }
  };

  const handleApplyPolished = () => {
    if (!polishedPreview) return;
    setOriginalBeforePolish(message);
    setMessage(polishedPreview);
    setPolishedPreview(null);
    setPolishError('');
    triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
  };

  const handleUndoPolish = () => {
    if (originalBeforePolish === null) return;
    setMessage(originalBeforePolish);
    setOriginalBeforePolish(null);
  };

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
    setConfirmPolish(false);

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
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
      return;
    }

    setSubmitting(true);

    // Run curved pixelated envelope flight to the header Torii Gate in sync with network dispatch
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
            ? ` Note for ${meta.shortName}: check ${targetEmail} once (including Spam) to confirm FormSubmit activation so all future emails arrive automatically.`
            : '';
          setSuccessMsg(
            `Message delivered through the Torii Gate to ${targetEmail}${refId}. ${meta.shortName} can reply directly to ${cleanEmail}.${activationNote}`
          );
          triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
          setName('');
          setEmail('');
          setMessage('');
          setPolishedPreview(null);
          setOriginalBeforePolish(null);
        } else {
          setSuccessMsg(
            data.message ||
              `Your message was validated. Tap the button below to send it directly to ${targetEmail}.`
          );
          setFallbackMailtoUrl(
            buildMailtoHref(cleanName, cleanEmail, topic, cleanMessage)
          );
        }
      } else {
        setSuccessMsg(
          data.message ||
            `Message delivered through the Torii Gate to ${meta.email}. Thank you!`
        );
        triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
        setName('');
        setEmail('');
        setMessage('');
        setPolishedPreview(null);
        setOriginalBeforePolish(null);
      }
    } catch {
      await flightPromise.catch(() => {});
      setErrorMsg(
        `Network error reaching the server. You can still send your message directly via your email app.`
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

      {/* Smooth Viewport-Fixed Pixel Envelope Flight Portal */}
      <ToriiEnvelopeFlightOverlay flight={activeFlight} />

      <div className="studio-wrap relative z-10">
        <div className="min-w-0 flex-1">
          {/* Bold Horizontal 06 CONNECT Chapter Header */}
          <HeroChapterHeader
            english="CONNECT"
            kanji="縁"
            number="06"
            meaning="Bond"
            className="mb-5 sm:mb-6"
          />

          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="t-h1 text-[var(--ink)]">
                Download Resume or Start a{' '}
                <em className="font-editorial-italic text-[var(--rose)]">
                  Conversation
                </em>
              </h2>
              <p className="mt-3 w-full text-[16.5px] leading-relaxed text-[var(--ink-muted)] sm:text-[17.5px]">
                Grab a one-page engineering dossier, open any direct channel, or send a sealed note straight through the Torii Gate to {meta.shortName}.
              </p>
            </div>
          </div>

          {/* =================================================================
              THREE DISTINCT COLOR-GRADED CARDS — TWILIGHT SAKURA SUITE
             ================================================================= */}
          <div className="mt-9 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch">
            {/* LEFT COLUMN: 2 Distinct Toned Utility Cards */}
            <div className="flex flex-col justify-between gap-7 lg:col-span-5">
              {/* CARD 1: WARM CHAMPAGNE-GOLD & WASHI RESUME DOSSIER */}
              <CursorGlow
                radius={380}
                glowColor="rgba(245, 199, 107, 0.22)"
                className="connect-card-resume p-6 sm:p-7"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#B47B24] via-[#F5C76B] to-[#FF9AD5]"
                />
                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#9A5B13] uppercase dark:text-[#F5C76B]">
                        Official Resume Dossier · Class of {meta.graduationYear}
                      </p>
                      <h3 className="font-display mt-2 text-[1.48rem] leading-snug font-semibold tracking-[-0.018em]">
                        Download {meta.shortName}&apos;s Resume
                      </h3>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[#B47B24]/40 bg-white/65 px-3 py-1.5 text-center dark:border-[#F5C76B]/45 dark:bg-[#1A110C]/80">
                      <span className="font-mono-num block text-[10px] font-bold tracking-[0.12em] text-[#9A5B13] uppercase dark:text-[#FDE68A]">
                        CGPA
                      </span>
                      <span className="font-mono-num tabular-nums text-base font-extrabold text-[#24180E] dark:text-[#FFF8EB]">
                        {meta.cgpa}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-[15px] leading-relaxed text-[#46311F] dark:text-[#EAD8BE]">
                    One-page technical summary highlighting AI/ML internships, production RAG systems, deep learning builds, and verified credentials.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={meta.resumeUrl}
                      download={meta.resumeFilename}
                      className="btn-primary shape-petal btn-shimmer-sweep"
                    >
                      Download PDF
                    </a>
                    <a
                      href={meta.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold-glow shape-petal min-h-[44px]"
                    >
                      View in Tab ↗
                    </a>
                  </div>
                </div>
              </CursorGlow>

              {/* CARD 2: COOL STARRY INDIGO-SAPPHIRE DIRECT CHANNELS BOARD */}
              <CursorGlow
                radius={380}
                glowColor="rgba(96, 165, 250, 0.22)"
                className="connect-card-channels flex-1 p-6 sm:p-7"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#1D4ED8] via-[#60A5FA] to-[#38BDF8]"
                />
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono-num text-xs font-extrabold tracking-[0.16em] text-[#1D4ED8] uppercase dark:text-[#7DD3FC]">
                        Direct Channels · Fast Dispatch
                      </p>
                      <span className="font-mono-num text-[11px] font-bold text-[#3B5588] dark:text-[#93C5FD]">
                        IST (UTC+5:30)
                      </span>
                    </div>

                    <dl className="mt-4 divide-y divide-[#1D4ED8]/15 border-t border-b border-[#1D4ED8]/15 dark:divide-[#60A5FA]/20 dark:border-[#60A5FA]/20">
                      <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                        <dt className="text-sm font-semibold text-[#3B5180] dark:text-[#B8D0F5]">
                          Email
                        </dt>
                        <dd className="flex min-w-0 items-center gap-2 text-sm font-semibold sm:text-[15px]">
                          <a
                            href={`mailto:${meta.email}`}
                            className="truncate font-semibold text-[#1D4ED8] underline-offset-4 hover:underline dark:text-[#93C5FD]"
                          >
                            {meta.email}
                          </a>
                          <button
                            type="button"
                            onClick={handleCopyEmail}
                            aria-label="Copy email address"
                            className="cursor-pointer rounded-lg border border-[#1D4ED8]/30 bg-white/80 px-2.5 py-1 font-mono-num text-[11px] font-bold text-[#1E3A8A] transition-colors hover:border-[#1D4ED8] hover:bg-white dark:border-[#60A5FA]/45 dark:bg-[#192D5C] dark:text-[#E0F2FE] dark:hover:bg-[#60A5FA] dark:hover:text-[#081226]"
                          >
                            {copiedEmail ? 'Copied ✓' : 'Copy'}
                          </button>
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-4 py-3.5">
                        <dt className="text-sm font-semibold text-[#3B5180] dark:text-[#B8D0F5]">
                          GitHub
                        </dt>
                        <dd className="text-sm font-semibold sm:text-[15px]">
                          <a
                            href={meta.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#1D4ED8] underline-offset-4 hover:underline dark:text-[#93C5FD]"
                          >
                            Tarunsingh465 ↗
                          </a>
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-4 py-3.5">
                        <dt className="text-sm font-semibold text-[#3B5180] dark:text-[#B8D0F5]">
                          LinkedIn
                        </dt>
                        <dd className="text-sm font-semibold sm:text-[15px]">
                          <a
                            href={meta.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#1D4ED8] underline-offset-4 hover:underline dark:text-[#93C5FD]"
                          >
                            {meta.shortName} ↗
                          </a>
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-4 py-3.5">
                        <dt className="text-sm font-semibold text-[#3B5180] dark:text-[#B8D0F5]">
                          Location
                        </dt>
                        <dd className="text-right text-sm font-semibold text-[#0F1C3A] sm:text-[15px] dark:text-[#EFF6FF]">
                          {meta.location}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="mt-4 text-xs font-medium text-[#425A8A] dark:text-[#A5C2EE]">
                    Open to AI/ML Engineering, Applied Data Science &amp; GenAI Research collaborations.
                  </p>
                </div>
              </CursorGlow>
            </div>

            {/* RIGHT COLUMN (CARD 3): LUMINOUS SAKURA-ROSE & PLUM CORRESPONDENCE STUDIO */}
            <CursorGlow
              radius={480}
              glowColor="rgba(255, 138, 210, 0.22)"
              className="connect-card-composer p-6 sm:p-8 lg:col-span-7"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#9D1763] via-[#FF8AD2] to-[#F5C76B]"
              />

              <div className="relative z-10">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#9D1763]/16 pb-5 dark:border-[#FF8AD2]/20">
                  <div>
                    <p className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#9D1763] uppercase dark:text-[#FF9AD5]">
                      Sakura Postcard Dispatch · Live Relay
                    </p>
                    <h3 className="font-display mt-1.5 text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[1.85rem]">
                      Send a <em className="font-editorial-italic text-[#9D1763] dark:text-[#FF9AD5]">Sealed Message</em>
                    </h3>
                    <p className="mt-1.5 text-[14.5px] text-[#4C3260] dark:text-[#E2CDE8]">
                      Delivered straight to {meta.email} via the glowing Torii Gate above.
                    </p>
                  </div>

                  {/* Decorative Corner Pixel Postmark Stamp */}
                  <div className="hidden items-center gap-2.5 rounded-xl border border-[#9D1763]/25 bg-white/70 px-3 py-2 sm:inline-flex dark:border-[#F5C76B]/35 dark:bg-[#190B24]/80">
                    <PixelPostmarkSeal />
                    <div className="text-left">
                      <span className="font-mono-num block text-[10px] font-extrabold tracking-[0.14em] text-[#9D1763] uppercase dark:text-[#F5C76B]">
                        Express Air
                      </span>
                      <span className="font-display text-xs font-semibold italic text-[#2B173D] dark:text-[#FCE7F3]">
                        To {meta.shortName}
                      </span>
                    </div>
                  </div>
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
                        className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A72] uppercase dark:text-[#F4CBE5]"
                      >
                        Your Name
                      </label>
                      <input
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
                        className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A72] uppercase dark:text-[#F4CBE5]"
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

                  {/* Clickable Tactile Topic Chips */}
                  <div className="flex flex-col gap-2">
                    <span className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A72] uppercase dark:text-[#F4CBE5]">
                      Select Topic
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

                  {/* Message Input + Always-Visible Crisp High-Contrast Polish Button */}
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="contact-message"
                        className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#5C3A72] uppercase dark:text-[#F4CBE5]"
                      >
                        Message
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        {originalBeforePolish !== null && (
                          <button
                            type="button"
                            onClick={handleUndoPolish}
                            className="btn-frosted shape-petal min-h-[36px] px-3 py-1 text-xs"
                          >
                            Undo polish
                          </button>
                        )}
                        <button
                          type="button"
                          data-ready={isDraftReadyForPolish ? 'true' : 'false'}
                          onClick={handleRequestPolishPrompt}
                          disabled={polishing || submitting}
                          className="btn-polish-crisp btn-shimmer-sweep touch-manipulation"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6L8 1z" />
                          </svg>
                          <span>
                            {polishing ? 'Polishing...' : 'Polish with Sensei-AI'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <textarea
                      ref={messageInputRef}
                      id="contact-message"
                      rows={4}
                      required
                      maxLength={2000}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (confirmPolish) setConfirmPolish(false);
                        if (polishError) setPolishError('');
                      }}
                      placeholder={`Write your note for ${meta.shortName}... (Optional: click Polish with Sensei-AI once 10+ chars are typed)`}
                      className="connect-input p-4"
                    />

                    <div className="flex items-center justify-between gap-2 text-xs text-[#593E6C] dark:text-[#D9BFE0]">
                      <span>
                        {!isDraftReadyForPolish
                          ? 'Write 10+ characters so Sensei-AI can help refine grammar & tone.'
                          : 'Ready! Click Polish with Sensei-AI anytime or send directly.'}
                      </span>
                      <span className="font-mono-num shrink-0 font-bold">
                        {charCountLabel}
                      </span>
                    </div>
                  </div>

                  {/* Consent Gate: Ask visitor explicitly before Sensei-AI polishes their text */}
                  {confirmPolish && (
                    <div
                      role="region"
                      aria-label="Confirm AI message polish"
                      className="pixel-reveal flex flex-col gap-3 rounded-xl border border-[#9D1763]/40 bg-white/85 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#FF8AD2]/45 dark:bg-[#190C24]/90"
                    >
                      <p className="text-sm font-semibold text-[#190E23] dark:text-[#FFF5FA]">
                        Would you like Sensei-AI to polish what you wrote for clarity and tone?
                      </p>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleConfirmPolishYes()}
                          className="btn-pink btn-sm shape-petal btn-shimmer-sweep min-h-[40px]"
                        >
                          Yes, polish it
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmPolish(false)}
                          className="btn-frosted btn-sm shape-petal min-h-[40px]"
                        >
                          No, keep mine
                        </button>
                      </div>
                    </div>
                  )}

                  {polishError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#DC2626]/45 bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B] dark:border-[#F87171]/45 dark:bg-[#351923] dark:text-[#FCA5A5]"
                    >
                      {polishError}
                    </div>
                  )}

                  {/* Polished Draft Preview (Never overwrites visitor text without approval) */}
                  {polishedPreview && (
                    <div
                      role="region"
                      aria-label="Sensei-AI polished message suggestion"
                      className="pixel-reveal space-y-3 rounded-xl border border-[#9D1763]/45 bg-white/90 p-4 dark:border-[#FF8AD2]/50 dark:bg-[#180C22]/90"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono-num text-xs font-extrabold text-[#9D1763] dark:text-[#FF9AD5]">
                          SENSEI-AI POLISHED SUGGESTION
                        </p>
                        <span className="text-xs font-medium text-[#593E6C] dark:text-[#D9BFE0]">
                          Review before applying
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap border-t border-[#9D1763]/18 pt-3 text-[15px] leading-relaxed text-[#190E23] dark:border-[#FF8AD2]/20 dark:text-[#FFF8FC]">
                        {polishedPreview}
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleApplyPolished}
                          className="btn-primary btn-sm shape-petal btn-shimmer-sweep min-h-[40px]"
                        >
                          Use Polished Message
                        </button>
                        <button
                          type="button"
                          onClick={() => setPolishedPreview(null)}
                          className="btn-frosted btn-sm shape-petal min-h-[40px]"
                        >
                          Keep Original
                        </button>
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#DC2626]/45 bg-[#FEF2F2] px-4 py-3 text-[15px] font-semibold text-[#991B1B] dark:border-[#F87171]/45 dark:bg-[#351923] dark:text-[#FCA5A5]"
                    >
                      {errorMsg}
                    </div>
                  )}

                  {successMsg && (
                    <div
                      role="status"
                      className="pixel-reveal rounded-xl border border-[#0F766E]/45 bg-[#ECFDF5] px-4 py-3 text-[15px] font-semibold text-[#065F46] dark:border-[#34D399]/50 dark:bg-[#0F2B2C] dark:text-[#6EE7B7]"
                    >
                      {successMsg}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      ref={sendBtnRef}
                      type="submit"
                      disabled={submitting || polishing}
                      className="btn-primary shape-petal btn-shimmer-sweep min-h-[46px] px-6 py-2.5 text-[15px]"
                    >
                      <PixelEnvelopeSprite size={20} className="shrink-0" />
                      <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
                    </button>

                    {fallbackMailtoUrl && (
                      <a href={fallbackMailtoUrl} className="btn-gold-glow shape-petal">
                        Open in Email App ↗
                      </a>
                    )}
                  </div>
                </form>
              </div>
            </CursorGlow>
          </div>
        </div>
      </div>
    </section>
  );
};

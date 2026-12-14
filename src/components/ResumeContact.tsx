import React, { useMemo, useState } from 'react';
import type { ProfileMeta } from '../types/profile';
import { triggerNeuronWave } from '../utils/neuronWave';
import { InlineChapterStamp, VerticalChapterRail } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';

interface ResumeContactProps {
  meta: ProfileMeta;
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

export const ResumeContact: React.FC<ResumeContactProps> = ({ meta }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('AI / Data Science Opportunity');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  // Consent-first AI polish states (only polishes what the visitor already typed, after asking Yes/No)
  const [confirmPolish, setConfirmPolish] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState('');
  const [polishedPreview, setPolishedPreview] = useState<string | null>(null);
  const [originalBeforePolish, setOriginalBeforePolish] = useState<string | null>(null);

  // Submission states
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fallbackMailtoUrl, setFallbackMailtoUrl] = useState<string | null>(null);

  const trimmedDraft = message.trim();
  const canOfferPolish = trimmedDraft.length >= 10 && !polishing && !submitting;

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

  const handleRequestPolishPrompt = () => {
    setPolishError('');
    setPolishedPreview(null);
    if (trimmedDraft.length < 10) {
      setPolishError(
        'Write at least a short draft (10+ characters) first, then Sensei-AI can polish it.'
      );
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
    if (!/^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]{2,}$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 10) {
      setErrorMsg('Please write a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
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
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send inquiry. Please try again.');
      } else if (data.delivered === false) {
        // Automatic Tier 3 browser relay: FormSubmit natively supports CORS from the visitor's browser,
        // bypassing server-side container proxies so emails still reach Tarun's Gmail automatically.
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
                  inquiry_id: data.id || `INQ-${Date.now().toString(36).toUpperCase()}`,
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
              needsActivation = msgLower.includes('activate') || msgLower.includes('confirm');
              if (fsPayload.success === true || fsPayload.success === 'true' || needsActivation) {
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
            `Message sent to ${targetEmail}${refId}. ${meta.shortName} can reply directly to ${cleanEmail}.${activationNote}`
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
          setFallbackMailtoUrl(buildMailtoHref(cleanName, cleanEmail, topic, cleanMessage));
        }
      } else {
        setSuccessMsg(data.message || `Message delivered to ${meta.email}. Thank you!`);
        triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
        setName('');
        setEmail('');
        setMessage('');
        setPolishedPreview(null);
        setOriginalBeforePolish(null);
      }
    } catch {
      setErrorMsg(
        `Network error reaching the server. You can still send your message directly via your email app.`
      );
      setFallbackMailtoUrl(buildMailtoHref(cleanName, cleanEmail, topic, cleanMessage));
    } finally {
      setSubmitting(false);
    }
  };

  const charCountLabel = useMemo(() => `${message.length} / 2000`, [message.length]);

  return (
    <section id="contact" className="studio-sec bg-[var(--canvas)]">
      <div className="studio-wrap">
        <div className="flex items-stretch gap-8 xl:gap-10">
          <VerticalChapterRail
            english="CONNECT"
            kanji="縁"
            number="06"
            meaning="Bond"
          />

          <div className="min-w-0 flex-1">
            <div>
              <InlineChapterStamp
                english="CONNECT"
                kanji="縁"
                number="06"
                meaning="Bond"
              />
              <h2 className="t-h2 mt-2.5 text-[var(--ink)]">
                Download Resume or Start a{' '}
                <em className="font-editorial-italic text-[var(--rose)]">
                  Conversation
                </em>
              </h2>
            </div>

            {/* Asymmetric Ink & Paper Dossier Split (Replaces 3 Identical Stacked Rectangles) */}
            <div className="mt-10 grid grid-cols-1 gap-10 border-t shoji-rule pt-9 lg:grid-cols-12 lg:gap-0">
              {/* Left Column: Tactile Editorial Resume Sheet + Hairline Direct Channels */}
              <div className="flex flex-col justify-between gap-10 lg:col-span-5 lg:pr-10">
                <CursorGlow
                  radius={360}
                  glowColor="rgba(184, 37, 122, 0.14)"
                  className="rounded-2xl border-[1.5px] border-[var(--rose)]/45 bg-gradient-to-br from-[var(--accent-soft)] via-[var(--surface)] to-[var(--surface-elevated)] p-6 shadow-[0_12px_30px_-14px_rgba(15,23,42,0.16)] sm:p-7 dark:shadow-[0_16px_36px_-12px_rgba(2,6,23,0.65)]"
                >
                  <div className="relative z-10">
                    <p className="font-mono-num text-xs font-bold tracking-[0.14em] text-[var(--rose)] uppercase">
                      Official Resume · Class of {meta.graduationYear} · CGPA {meta.cgpa}
                    </p>
                    <h3 className="t-lead mt-2.5 text-[var(--ink)]">
                      Download {meta.shortName}&apos;s Resume
                    </h3>
                    <p className="t-small mt-2.5 text-[var(--ink-muted)]">
                      One-page PDF summarizing engineering internships, flagship AI/ML builds, and verified certifications.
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

                <div>
                  <p className="font-mono-num text-xs font-bold tracking-[0.16em] text-[var(--rose)] uppercase">
                    Direct Channels
                  </p>
                  <dl className="mt-3 divide-y shoji-rule border-t border-b shoji-rule">
                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                      <dt className="text-sm font-medium text-[var(--ink-muted)]">
                        Email
                      </dt>
                      <dd className="min-w-0 truncate text-sm font-semibold sm:text-[15px]">
                        <a href={`mailto:${meta.email}`} className="link-clean">
                          {meta.email}
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                      <dt className="text-sm font-medium text-[var(--ink-muted)]">
                        GitHub
                      </dt>
                      <dd className="text-sm font-semibold sm:text-[15px]">
                        <a
                          href={meta.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-clean"
                        >
                          Tarunsingh465 ↗
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                      <dt className="text-sm font-medium text-[var(--ink-muted)]">
                        LinkedIn
                      </dt>
                      <dd className="text-sm font-semibold sm:text-[15px]">
                        <a
                          href={meta.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-clean"
                        >
                          {meta.shortName} ↗
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                      <dt className="text-sm font-medium text-[var(--ink-muted)]">
                        Location
                      </dt>
                      <dd className="text-right text-sm font-semibold text-[var(--ink)] sm:text-[15px]">
                        {meta.location}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Right Column: Open Hairline Contact Workspace with Consent-First Sensei-AI Polish */}
              <CursorGlow
                radius={460}
                className="border-t shoji-rule pt-8 lg:col-span-7 lg:border-t-0 lg:border-l shoji-rule lg:pt-0 lg:pl-10"
              >
                <div className="relative z-10">
                  <h3 className="t-lead text-[var(--ink)]">Send a Message</h3>
                  <p className="t-small mt-1.5 text-[var(--ink-muted)]">
                    Messages are delivered directly to {meta.email} — for AI/ML internships, Data Science roles, or technical collaborations.
                  </p>

                  <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-6">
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

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="contact-name"
                          className="font-mono-num text-xs font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase"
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
                          className="h-12 w-full rounded-xl border-[1.5px] border-[var(--btn-glass-border)] bg-[var(--surface)] px-4 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 transition-colors focus:border-[var(--rose)] focus:outline-none dark:bg-[var(--surface-elevated)]"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="contact-email"
                          className="font-mono-num text-xs font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase"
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
                          className="h-12 w-full rounded-xl border-[1.5px] border-[var(--btn-glass-border)] bg-[var(--surface)] px-4 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 transition-colors focus:border-[var(--rose)] focus:outline-none dark:bg-[var(--surface-elevated)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="contact-topic"
                        className="font-mono-num text-xs font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase"
                      >
                        Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="h-12 w-full rounded-xl border-[1.5px] border-[var(--btn-glass-border)] bg-[var(--surface)] px-4 text-[15px] font-medium text-[var(--ink)] transition-colors focus:border-[var(--rose)] focus:outline-none dark:bg-[var(--surface-elevated)]"
                      >
                        <option value="AI / Data Science Opportunity">
                          AI / Data Science Opportunity
                        </option>
                        <option value="Generative AI / RAG Project">
                          Generative AI / RAG Project
                        </option>
                        <option value="FastAPI & Backend Engineering">
                          FastAPI &amp; Backend Engineering
                        </option>
                        <option value="General Inquiry">General Inquiry</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="contact-message"
                          className="font-mono-num text-xs font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase"
                        >
                          Message
                        </label>
                        <div className="flex items-center gap-2">
                          {originalBeforePolish !== null && (
                            <button
                              type="button"
                              onClick={handleUndoPolish}
                              className="btn-frosted shape-petal min-h-[34px] px-3 py-1 text-xs"
                            >
                              Undo polish
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleRequestPolishPrompt}
                            disabled={!canOfferPolish}
                            className="btn-frosted-accent shape-petal btn-shimmer-sweep min-h-[34px] touch-manipulation px-3 py-1 text-xs"
                          >
                            <span>{polishing ? 'Polishing...' : 'Polish with Sensei-AI'}</span>
                          </button>
                        </div>
                      </div>

                      <textarea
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
                        placeholder={`Write your message for ${meta.shortName}... (Once typed, Sensei-AI can help polish it if you'd like)`}
                        className="w-full rounded-xl border-[1.5px] border-[var(--btn-glass-border)] bg-[var(--surface)] p-4 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 transition-colors focus:border-[var(--rose)] focus:outline-none dark:bg-[var(--surface-elevated)]"
                      />

                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                        <span>
                          {trimmedDraft.length < 10
                            ? 'Type your own draft first (10+ characters) to unlock optional AI polishing.'
                            : 'Optional: ask Sensei-AI to tidy grammar and tone before sending.'}
                        </span>
                        <span className="font-mono-num shrink-0 font-semibold">
                          {charCountLabel}
                        </span>
                      </div>
                    </div>

                    {/* Consent Gate: Ask visitor explicitly before Sensei-AI polishes their text */}
                    {confirmPolish && (
                      <div
                        role="region"
                        aria-label="Confirm AI message polish"
                        className="pixel-reveal flex flex-col gap-3 border-t border-b border-[var(--rose)] bg-[var(--sodium-soft)]/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <p className="text-sm font-semibold text-[var(--ink)]">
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
                        className="border-t border-b border-[var(--coral)] bg-[var(--coral-soft)] px-4 py-3 text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]"
                      >
                        {polishError}
                      </div>
                    )}

                    {/* Polished Draft Preview (Never overwrites visitor text without approval) */}
                    {polishedPreview && (
                      <div
                        role="region"
                        aria-label="Sensei-AI polished message suggestion"
                        className="pixel-reveal space-y-3 border border-[var(--rose)] bg-[var(--surface)]/80 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                            SENSEI-AI POLISHED SUGGESTION
                          </p>
                          <span className="text-xs font-medium text-[var(--ink-muted)]">
                            Review before applying
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap border-t shoji-rule pt-3 text-[15px] leading-relaxed text-[var(--ink)]">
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
                        className="border-t border-b border-[var(--coral)] bg-[var(--coral-soft)] px-4 py-3 text-[15px] font-semibold text-[#991B1B] dark:text-[#FCA5A5]"
                      >
                        {errorMsg}
                      </div>
                    )}

                    {successMsg && (
                      <div
                        role="status"
                        className="border-t border-b border-[var(--teal)] bg-[var(--mint-soft)] px-4 py-3 text-[15px] font-semibold text-[#065F46] dark:text-[#6EE7B7]"
                      >
                        {successMsg}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={submitting || polishing}
                        className="btn-primary shape-petal btn-shimmer-sweep"
                      >
                        {submitting ? 'Sending...' : 'Send Message'}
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
      </div>
    </section>
  );
};

import React, { useMemo, useState } from 'react';
import type { ProfileMeta } from '../types/profile';
import { triggerNeuronWave } from '../utils/neuronWave';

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
    const subject = encodeURIComponent(`[Portfolio] ${selectedTopic} — ${senderName || 'Visitor'}`);
    const body = encodeURIComponent(
      `${bodyText}\n\n—\nFrom: ${senderName} (${senderEmail})`
    );
    return `mailto:${meta.email}?subject=${subject}&body=${body}`;
  };

  const handleRequestPolishPrompt = () => {
    setPolishError('');
    setPolishedPreview(null);
    if (trimmedDraft.length < 10) {
      setPolishError('Write at least a short draft (10+ characters) first, then Sensei-AI can polish it.');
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
        setPolishError(data.error || 'Could not polish your draft right now. Your text is unchanged.');
      } else {
        setPolishedPreview(data.polished);
        triggerNeuronWave({ variant: 'widget', accent: '#FF9AD5' });
      }
    } catch {
      setPolishError('Could not reach Sensei-AI right now. Your original draft is still ready to send.');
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
    <section id="contact" className="pixel-dot-bg studio-sec bg-[var(--canvas)]">
      <div className="studio-wrap">
        <div>
          <p className="t-micro font-bold text-[var(--rose)]">
            06. Resume &amp; Contact
          </p>
          <h2 className="t-h2 mt-2 text-[var(--ink)]">
            Download Resume or Start a{' '}
            <em className="font-editorial-italic text-[var(--rose)]">Conversation</em>
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left Column: Signature Pink Resume Widget + Direct Links Widget */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="bento-card-pink overflow-hidden p-7">
              <div className="mb-4 flex items-center gap-1.5" aria-hidden="true">
                <span className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)] bg-[var(--ink)]" />
                <span className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)]" />
                <span className="inline-block h-3 w-8 border-[1.5px] border-[var(--border-strong)] bg-[var(--blue)]" />
              </div>
              <p className="t-micro font-extrabold text-[var(--card-pink-fg)]">
                Official Resume · Class of {meta.graduationYear} · CGPA {meta.cgpa}
              </p>
              <h3 className="t-lead mt-2 text-[var(--card-pink-fg)]">
                Download {meta.shortName}&apos;s Resume
              </h3>
              <p className="t-small mt-2.5 text-[var(--card-pink-fg)] opacity-90">
                One-page PDF summarizing engineering internships, flagship AI/ML builds, and certifications.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={meta.resumeUrl}
                  download={meta.resumeFilename}
                  className="btn-primary"
                >
                  Download PDF
                </a>
                <a
                  href={meta.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  View in Tab ↗
                </a>
              </div>
            </div>

            <div className="bento-card flex-1 p-7">
              <p className="t-micro font-bold text-[var(--rose)]">Direct Channels</p>
              <dl className="mt-4 divide-y divide-[var(--line)]">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[15px] font-medium text-[var(--ink-muted)]">
                    Email
                  </dt>
                  <dd className="min-w-0 truncate text-[15px] font-bold">
                    <a href={`mailto:${meta.email}`} className="link-clean">
                      {meta.email}
                    </a>
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[15px] font-medium text-[var(--ink-muted)]">
                    GitHub
                  </dt>
                  <dd className="text-[15px] font-bold">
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
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[15px] font-medium text-[var(--ink-muted)]">
                    LinkedIn
                  </dt>
                  <dd className="text-[15px] font-bold">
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
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[15px] font-medium text-[var(--ink-muted)]">
                    Location
                  </dt>
                  <dd className="text-right text-[15px] font-bold text-[var(--ink)]">
                    {meta.location}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right Column: Clean Inquiry Form Widget with Consent-First Sensei-AI Message Polish */}
          <div className="bento-card pixel-corner flex flex-col justify-between p-7 md:p-8 lg:col-span-7">
            <div>
              <h3 className="t-lead text-[var(--ink)]">Send a Message</h3>
              <p className="t-small mt-1.5 text-[var(--ink-muted)]">
                Messages are sent directly to {meta.email} — for AI/ML internships, Data Science roles, or technical collaborations.
              </p>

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

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="contact-name"
                      className="text-[15px] font-bold text-[var(--ink)]"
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
                      className="h-12 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--sakura)]"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="contact-email"
                      className="text-[15px] font-bold text-[var(--ink)]"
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
                      className="h-12 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--sakura)]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="contact-topic"
                    className="text-[15px] font-bold text-[var(--ink)]"
                  >
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="h-12 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 text-[16px] text-[var(--ink)] transition-colors focus:border-[var(--sakura)] dark:bg-[#192442]"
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
                      className="text-[15px] font-bold text-[var(--ink)]"
                    >
                      Message
                    </label>
                    <div className="flex items-center gap-2.5">
                      {originalBeforePolish !== null && (
                        <button
                          type="button"
                          onClick={handleUndoPolish}
                          className="text-xs font-bold text-[var(--ink-muted)] underline decoration-[var(--sakura)] underline-offset-4 transition-colors hover:text-[var(--rose)]"
                        >
                          Undo polish
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRequestPolishPrompt}
                        disabled={!canOfferPolish}
                        className="inline-flex min-h-[34px] touch-manipulation items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 font-ui text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--sakura)] hover:bg-[var(--sakura)] hover:text-[#0B1020] disabled:cursor-not-allowed disabled:opacity-45"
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
                    className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] p-4 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--sakura)]"
                  />

                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span>
                      {trimmedDraft.length < 10
                        ? 'Type your own draft first (10+ characters) to unlock optional AI polishing.'
                        : 'Optional: ask Sensei-AI to tidy grammar and tone before sending.'}
                    </span>
                    <span className="font-mono-num shrink-0 font-semibold">{charCountLabel}</span>
                  </div>
                </div>

                {/* Consent Gate: Ask visitor explicitly before Sensei-AI polishes their text */}
                {confirmPolish && (
                  <div
                    role="region"
                    aria-label="Confirm AI message polish"
                    className="bento-well pixel-reveal flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Would you like Sensei-AI to polish what you wrote for clarity and tone?
                    </p>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleConfirmPolishYes()}
                        className="btn-pink btn-sm min-h-[40px]"
                      >
                        Yes, polish it
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPolish(false)}
                        className="btn-secondary btn-sm min-h-[40px]"
                      >
                        No, keep mine
                      </button>
                    </div>
                  </div>
                )}

                {polishError && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[var(--coral)] bg-[var(--coral-soft)] px-4 py-3 text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {polishError}
                  </div>
                )}

                {/* Polished Draft Preview (Never overwrites visitor text without approval) */}
                {polishedPreview && (
                  <div
                    role="region"
                    aria-label="Sensei-AI polished message suggestion"
                    className="bento-well pixel-reveal space-y-3 border-2 border-[var(--sakura)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                        SENSEI-AI POLISHED SUGGESTION
                      </p>
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        Review before applying
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 text-[15px] leading-relaxed text-[var(--ink)]">
                      {polishedPreview}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleApplyPolished}
                        className="btn-primary btn-sm min-h-[40px]"
                      >
                        Use Polished Message
                      </button>
                      <button
                        type="button"
                        onClick={() => setPolishedPreview(null)}
                        className="btn-secondary btn-sm min-h-[40px]"
                      >
                        Keep Original
                      </button>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[var(--coral)] bg-[var(--coral-soft)] px-4 py-3 text-[15px] font-semibold text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="rounded-xl border-2 border-[var(--teal)] bg-[var(--mint-soft)] px-4 py-3 text-[15px] font-semibold text-[#065F46] dark:text-[#6EE7B7]"
                  >
                    {successMsg}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting || polishing}
                    className="btn-primary"
                  >
                    {submitting ? 'Sending...' : 'Send Message'}
                  </button>

                  {fallbackMailtoUrl && (
                    <a
                      href={fallbackMailtoUrl}
                      className="btn-pink"
                    >
                      Open in Email App ↗
                    </a>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

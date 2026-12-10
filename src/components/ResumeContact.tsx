import React, { useState } from 'react';
import type { ProfileMeta } from '../types/profile';
import { triggerNeuronWave } from '../utils/neuronWave';

interface ResumeContactProps {
  meta: ProfileMeta;
}

export const ResumeContact: React.FC<ResumeContactProps> = ({ meta }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('AI / Data Science Opportunity');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Please write a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send inquiry. Please try again.');
      } else {
        setSuccessMsg(data.message || 'Message received. Thank you!');
        triggerNeuronWave({ variant: 'widget', accent: '#22C98A' });
        setName('');
        setEmail('');
        setMessage('');
      }
    } catch {
      setErrorMsg('Network error while contacting the backend. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="pixel-dot-bg studio-sec bg-[var(--canvas)]">
      <div className="studio-wrap">
        <div>
          <p className="t-micro font-bold text-[var(--rose)]">
            06. Resume &amp; Contact
          </p>
          <h2 className="t-h2 mt-2 text-[var(--ink)]">
            Download Resume or Start a Conversation
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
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
                Complete one-page PDF covering experience, featured AI/ML systems, and certifications.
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
                  rel="noreferrer"
                  className="btn-secondary"
                >
                  View in Tab ↗
                </a>
              </div>
            </div>

            <div className="bento-card p-7">
              <p className="t-micro font-bold text-[var(--rose)]">Direct Channels</p>
              <dl className="mt-4 divide-y divide-[var(--line)]">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[15px] font-medium text-[var(--ink-muted)]">
                    Email
                  </dt>
                  <dd className="text-[15px] font-bold">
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
                      rel="noreferrer"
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
                      rel="noreferrer"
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
                  <dd className="text-[15px] font-bold text-[var(--ink)]">
                    {meta.location}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right Column: Clean Inquiry Form Widget */}
          <div className="bento-card pixel-corner p-7 md:p-8 lg:col-span-7">
            <h3 className="t-lead text-[var(--ink)]">Send a Message</h3>
            <p className="t-small mt-1.5 text-[var(--ink-muted)]">
              For AI/ML internships, Data Science roles, or project discussions.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
                <label
                  htmlFor="contact-message"
                  className="text-[15px] font-bold text-[var(--ink)]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Write a message for ${meta.shortName}...`}
                  className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] p-4 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--sakura)]"
                />
              </div>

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

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

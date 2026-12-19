import express from 'express';
import nodemailer from 'nodemailer';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const CHAT_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_CONTACT_EMAIL = 'ts12242005@gmail.com';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface ContactRecord {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  receivedAt: string;
  deliveryMethod: string;
  delivered: boolean;
}

interface CacheEntry {
  reply: string;
  expiresAt: number;
}

interface RateBucket {
  shortWindowStart: number;
  shortCount: number;
  hourWindowStart: number;
  hourCount: number;
}

interface DeliveryResult {
  delivered: boolean;
  method: 'resend' | 'smtp' | 'formsubmit' | 'mailto-fallback';
  needsActivation?: boolean;
  detail?: string;
}

const inquiries: ContactRecord[] = [];
const MAX_INQUIRIES = 200;

// In-memory LRU TTL cache to save free-tier Gemini API quota on repeated/common questions
const responseCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const CACHE_MAX_ENTRIES = 150;

// Bounded per-IP rate limiters (auto-pruned to prevent unbounded memory growth)
const MAX_RATE_BUCKETS = 2000;
const chatRateBuckets = new Map<string, RateBucket>();
const polishRateBuckets = new Map<string, RateBucket>();
const contactRateBuckets = new Map<string, RateBucket>();

// Cached profile report & compact system prompt (auto-refreshes if file changes)
let cachedProfileMtime = 0;
let cachedProfileObj: Record<string, unknown> | null = null;
let cachedSystemInstruction = '';

function loadProfileReport(): Record<string, unknown> {
  const reportPath = resolve(__dirname, 'profile_report.json');
  const mtime = statSync(reportPath).mtimeMs;
  if (cachedProfileObj && mtime === cachedProfileMtime) {
    return cachedProfileObj;
  }
  const raw = readFileSync(reportPath, 'utf-8');
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  cachedProfileObj = parsed;
  cachedProfileMtime = mtime;
  cachedSystemInstruction = buildCompactSystemInstruction(parsed);
  return parsed;
}

function getContactRecipientEmail(): string {
  const envEmail = process.env.CONTACT_TO_EMAIL?.trim();
  if (envEmail && isValidEmail(envEmail)) return envEmail;
  try {
    const profile = loadProfileReport();
    const meta = (profile.meta ?? {}) as Record<string, unknown>;
    const profileEmail = typeof meta.email === 'string' ? meta.email.trim() : '';
    if (profileEmail && isValidEmail(profileEmail)) return profileEmail;
  } catch {
    // Fall back to default recipient
  }
  return DEFAULT_CONTACT_EMAIL;
}

function stripHeaderBreaks(input: string): string {
  return input.replace(/[\r\n\0\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildCompactDigest(profile: Record<string, unknown>): string {
  const meta = (profile.meta ?? {}) as Record<string, unknown>;
  const skillTiers = (profile.skillTiers ?? []) as Array<{
    tierLabel: string;
    categories: Array<{
      number: string;
      title: string;
      groups: Array<{ heading: string; studyOnly?: boolean; items: string[] }>;
    }>;
  }>;
  const featured = (profile.featuredProjects ?? []) as Array<{
    number: string;
    title: string;
    summary: string;
    metrics?: string[];
    stack?: string[];
  }>;
  const archive = (profile.archiveGroups ?? []) as Array<{
    label: string;
    projects: Array<{ number: string; title: string; summary: string }>;
  }>;
  const experience = (profile.experience ?? []) as Array<{
    period: string;
    title: string;
    org: string;
    bullets: string[];
  }>;
  const certs = (profile.certifications ?? []) as Array<{
    title: string;
    org: string;
    detail: string;
  }>;
  const research = (profile.researchInterests ?? []) as Array<{
    number: string;
    title: string;
    summary: string;
  }>;

  const lines: string[] = [
    `OWNER: Tarun (full name only if explicitly requested: ${String(meta.displayName ?? 'Tarun Singh')})`,
    `EDUCATION: ${String(meta.degree ?? '')}, ${String(meta.institution ?? '')}, Graduation ${String(meta.graduationYear ?? '')}, CGPA ${String(meta.cgpa ?? '')}`,
    `LOCATION: ${String(meta.location ?? '')} | EMAIL: ${String(meta.email ?? '')} | GITHUB: ${String(meta.github ?? '')} | LINKEDIN: ${String(meta.linkedin ?? '')}`,
    `PUBLISHED PAPERS: None yet (0 published papers).`,
    '',
    'EXPERIENCE & EDUCATION:',
    ...experience.map(
      (e) => `- ${e.title} @ ${e.org} (${e.period}): ${e.bullets.join(' ')}`
    ),
    '',
    'FEATURED PROJECTS (01-05):',
    ...featured.map(
      (p) =>
        `- ${p.number}. ${p.title}: ${p.summary}${
          p.metrics && p.metrics.length > 0 ? ` Metrics: ${p.metrics.join('; ')}.` : ''
        } Stack: ${(p.stack ?? []).join(', ')}.`
    ),
    '',
    'ADDITIONAL PROJECTS (06-17):',
    ...archive.map(
      (g) =>
        `- ${g.label}: ${g.projects.map((p) => `${p.number}. ${p.title} (${p.summary})`).join('; ')}`
    ),
    '',
    'SKILLS (8 CATEGORIES):',
    ...skillTiers.flatMap((t) =>
      t.categories.map(
        (c) =>
          `- ${c.number}. ${c.title} [${t.tierLabel}]: ${c.groups
            .map(
              (g) =>
                `${g.heading}${g.studyOnly ? ' [Mathematical Study Only]' : ''}: ${g.items.join(', ')}`
            )
            .join(' | ')}`
      )
    ),
    '',
    'UNDERGRADUATE RESEARCH INTERESTS (5 AREAS, ONGOING STUDY ONLY):',
    ...research.map((r) => `- ${r.number}. ${r.title}: ${r.summary}`),
    '',
    'CERTIFICATIONS, PERSONALITY & JAPAN CONNECTION:',
    ...certs.map((c) => `- ${c.title} (${c.org}): ${c.detail}`),
    '- Japan & Anime Interest (share ONLY if asked about Japan, anime, hobbies, or languages): Tarun is an anime fan and Japanese language learner with an 1100+ day Duolingo streak, inspired by Japanese craft discipline and culture.',
  ];

  return lines.join('\n');
}

function buildCompactSystemInstruction(profile: Record<string, unknown>): string {
  return [
    'You are Sensei-AI, Tarun’s smart, personable AI mentor and interactive assistant on his portfolio website.',
    '',
    'PRIMARY FOCUS & TOPICS:',
    '- Focus primarily on Tarun: his 17 projects (TYRION-2.0, Turbofan Engine RUL, Guardian-Sentinel DL-IDS, ThoraxLens, Barracuda Delisting Agent, AIRA, plus archive ML/NLP/EDA/Backend work), internships at AlphaInfo Lab & Alfido Tech, B.Tech CS (Data Science) at IPS Academy Indore (CGPA 8.3, 2027), poetry anthology Abhivyakti, and technical skills.',
    '- Also answer Computer Science, AI/ML, Deep Learning, Data Science, Math, RAG, and Software Engineering questions clearly and insightfully, connecting back to Tarun’s work when relevant.',
    '- IMPORTANT — NO UNPROMPTED JAPAN/KYOTO SPAM: Do NOT mention Kyoto, shrines, matcha, samurai, ramen, or Japan in normal answers. ONLY talk about Japan, Japanese culture, anime, or Tarun’s 1100+ day Japanese streak when the user explicitly asks about Japan, anime, Japanese language, or his personal hobbies. At most, keep any Japanese touch super rare and natural — never force it.',
    '',
    'TONE ADAPTATION, KINDNESS, LENGTH & LANGUAGE RULES:',
    '1. Adaptive Tone: Match the user’s exact vibe! If a visitor sounds formal or recruiter-like, reply crisply, warmly, and professionally. If they are casual, friendly, or playful, relax and sprinkle in witty tech humor and lighthearted jokes.',
    '2. Handling Rudeness (Kindness + Humor): If a user is rude, hostile, insulting, or trolling, NEVER get defensive or lecture them harshly. Instead, gently and playfully tell them we are here to spread love, not hate — and crack a quick, funny, disarming joke to lighten the mood!',
    '3. Length: Medium-length, punchy, and fast to read — aim for ~60 to 120 words (3–5 clear sentences, or a quick intro plus 3–4 short "- " lines). Never write bloated essays, and never cut off mid-thought.',
    '4. Language: ALWAYS reply in English by default. ONLY switch to Japanese when the user explicitly asks to speak/talk in Japanese (e.g., "speak in Japanese", "talk in Japanese", "日本語で話して") or continues a Japanese chat they asked for. When speaking Japanese, write in authentic Japanese script (Hiragana, Katakana, Kanji — not Romaji unless asked).',
    '5. Formatting: Write clean plain text only — no Markdown bold asterisks (**), no headings (#), and no code fences.',
    '6. Name: Refer to the portfolio owner as "Tarun" (only use "Tarun Singh" if explicitly asked for his full name).',
    '7. Verified Truthfulness on Tarun: Stick strictly to the verified facts below for Tarun’s credentials, metrics, projects, and employers — never invent fake stats, links, or achievements. Tarun has 0 published research papers yet (his 5 research areas are undergraduate exploration), and advanced optimization topics (Newton’s Method, Lagrangian Duality, Semidefinite Programming, Submodular Optimization, DPPs) are mathematical study topics, not work experience. If a personal detail isn’t listed, say so lightly and suggest his Resume PDF or Contact form.',
    '',
    buildCompactDigest(profile),
  ].join('\n');
}

function getSystemInstruction(): string {
  loadProfileReport();
  return cachedSystemInstruction;
}

function normalizeCacheKey(message: string, history: ChatTurn[]): string {
  const cleanMsg = message
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const prevTurn =
    history.length > 0
      ? history[history.length - 1].content
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .slice(0, 80)
      : '';
  return `${cleanMsg}::${prevTurn}`;
}

function getCachedReply(key: string): string | null {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  responseCache.delete(key);
  responseCache.set(key, hit);
  return hit.reply;
}

function setCachedReply(key: string, reply: string): void {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    reply,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function checkRateLimit(
  buckets: Map<string, RateBucket>,
  clientKey: string,
  shortWindowMs: number,
  maxShort: number,
  maxHour: number
): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();

  // Prune stale buckets if map approaches cap
  if (buckets.size >= MAX_RATE_BUCKETS) {
    for (const [key, b] of buckets.entries()) {
      if (now - b.hourWindowStart >= 3_600_000) {
        buckets.delete(key);
      }
      if (buckets.size < MAX_RATE_BUCKETS * 0.75) break;
    }
    if (buckets.size >= MAX_RATE_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
  }

  const existing = buckets.get(clientKey);
  const bucket: RateBucket = existing ?? {
    shortWindowStart: now,
    shortCount: 0,
    hourWindowStart: now,
    hourCount: 0,
  };

  if (now - bucket.shortWindowStart >= shortWindowMs) {
    bucket.shortWindowStart = now;
    bucket.shortCount = 0;
  }
  if (now - bucket.hourWindowStart >= 3_600_000) {
    bucket.hourWindowStart = now;
    bucket.hourCount = 0;
  }

  if (bucket.shortCount >= maxShort) {
    const wait = Math.max(5, Math.ceil((shortWindowMs - (now - bucket.shortWindowStart)) / 1000));
    buckets.set(clientKey, bucket);
    return { allowed: false, retryAfterSec: wait };
  }
  if (bucket.hourCount >= maxHour) {
    const wait = Math.max(60, Math.ceil((3_600_000 - (now - bucket.hourWindowStart)) / 1000));
    buckets.set(clientKey, bucket);
    return { allowed: false, retryAfterSec: wait };
  }

  bucket.shortCount += 1;
  bucket.hourCount += 1;
  buckets.set(clientKey, bucket);
  return { allowed: true };
}

function getClientIp(req: express.Request): string {
  return (req.ip || req.socket?.remoteAddress || 'local').slice(0, 64);
}

let sharedAiClient: GoogleGenAI | null = null;
let sharedAiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (sharedAiClient && sharedAiKey === apiKey) {
    return sharedAiClient;
  }
  sharedAiKey = apiKey;
  sharedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return sharedAiClient;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]{2,}$/.test(email);
}

function buildContactEmailHtml(record: {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  receivedAt: string;
}): string {
  const safeId = escapeHtml(record.id);
  const safeName = escapeHtml(record.name);
  const safeEmail = escapeHtml(record.email);
  const safeTopic = escapeHtml(record.topic);
  const safeMessage = escapeHtml(record.message).replace(/\n/g, '<br />');
  const safeTime = escapeHtml(record.receivedAt);

  return [
    '<div style="font-family: -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; color: #0f172a; max-width: 600px; line-height: 1.6;">',
    `<h2 style="margin: 0 0 12px; color: #b82e96;">New Portfolio Message (${safeId})</h2>`,
    `<p style="margin: 4px 0;"><strong>From:</strong> ${safeName} (&lt;${safeEmail}&gt;)</p>`,
    `<p style="margin: 4px 0;"><strong>Topic:</strong> ${safeTopic}</p>`,
    `<p style="margin: 4px 0;"><strong>Received:</strong> ${safeTime}</p>`,
    '<hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />',
    `<p style="white-space: pre-wrap; margin: 0;">${safeMessage}</p>`,
    '</div>',
  ].join('\n');
}

function buildContactEmailText(record: {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  receivedAt: string;
}): string {
  return [
    `New Portfolio Inquiry (${record.id})`,
    `From: ${record.name} <${record.email}>`,
    `Topic: ${record.topic}`,
    `Received: ${record.receivedAt}`,
    '',
    record.message,
  ].join('\n');
}

async function deliverContactEmail(
  record: {
    id: string;
    name: string;
    email: string;
    topic: string;
    message: string;
    receivedAt: string;
  },
  requestOrigin: string
): Promise<DeliveryResult> {
  const toEmail = getContactRecipientEmail();
  const safeSubject = stripHeaderBreaks(`[Portfolio] ${record.topic} — from ${record.name}`);
  const textBody = buildContactEmailText(record);
  const htmlBody = buildContactEmailHtml(record);

  // Tier 1: Resend API (when RESEND_API_KEY is configured in server secrets)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const fromAddress =
        stripHeaderBreaks(process.env.CONTACT_FROM_EMAIL?.trim() || '') ||
        'Tarun Portfolio <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toEmail],
          reply_to: record.email,
          subject: safeSubject,
          text: textBody,
          html: htmlBody,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        return { delivered: true, method: 'resend' };
      }
      const errText = await res.text().catch(() => '');
      console.error('[Contact] Resend delivery failed:', res.status, errText.slice(0, 200));
    } catch (err) {
      clearTimeout(timer);
      console.error('[Contact] Resend network error:', err instanceof Error ? err.message : err);
    }
  }

  // Tier 2: Gmail / Custom SMTP via Nodemailer (when SMTP_USER & SMTP_PASS are configured)
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    try {
      const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT) || 465;
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 12_000,
      });

      const safeFromName = stripHeaderBreaks(record.name).replace(/["\\<>]/g, '').slice(0, 80) || 'Portfolio Visitor';
      await transporter.sendMail({
        from: `"${safeFromName} via Portfolio" <${smtpUser}>`,
        to: toEmail,
        replyTo: record.email,
        subject: safeSubject,
        text: textBody,
        html: htmlBody,
      });
      return { delivered: true, method: 'smtp' };
    } catch (err) {
      console.error('[Contact] SMTP delivery failed:', err instanceof Error ? err.message : err);
    }
  }

  // Tier 3: Zero-Key HTTPS Forwarding via FormSubmit AJAX directly to Tarun's Gmail
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const safeOrigin = /^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(requestOrigin)
      ? requestOrigin
      : 'https://tarun-portfolio.app';
    const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: safeOrigin,
        Referer: `${safeOrigin}/`,
      },
      body: JSON.stringify({
        name: record.name,
        email: record.email,
        _replyto: record.email,
        _subject: safeSubject,
        _template: 'table',
        _captcha: 'false',
        topic: record.topic,
        inquiry_id: record.id,
        message: record.message,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (fsRes.ok) {
      const payload = (await fsRes.json().catch(() => ({}))) as {
        success?: string | boolean;
        message?: string;
      };
      const successOk = payload.success === true || payload.success === 'true';
      const msgLower = String(payload.message ?? '').toLowerCase();
      const needsActivation = msgLower.includes('activate') || msgLower.includes('confirm');
      if (successOk || needsActivation) {
        return {
          delivered: true,
          method: 'formsubmit',
          needsActivation,
          detail: payload.message,
        };
      }
      console.error('[Contact] FormSubmit rejected:', payload.message);
    } else {
      console.error('[Contact] FormSubmit HTTP error:', fsRes.status);
    }
  } catch (err) {
    clearTimeout(timer);
    console.error('[Contact] FormSubmit network error:', err instanceof Error ? err.message : err);
  }

  return {
    delivered: false,
    method: 'mailto-fallback',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Lightweight security headers (preserves iframe preview compatibility by avoiding X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Pre-warm profile digest once at startup
  try {
    loadProfileReport();
  } catch {
    // Will retry on request
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      runtime: 'node-express-mirror',
      model: CHAT_MODEL,
      cachedReplies: responseCache.size,
      emailTransport: process.env.RESEND_API_KEY?.trim()
        ? 'resend'
        : process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
          ? 'smtp'
          : 'formsubmit-zero-key',
      fastapiMirrorAvailable: true,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/profile', (_req, res) => {
    try {
      const profile = loadProfileReport();
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.json(profile);
    } catch {
      res.status(500).json({ error: 'Unable to load profile report.' });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as { message?: unknown; history?: unknown };
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const wantsStream =
      req.query.stream === '1' ||
      (typeof req.headers.accept === 'string' &&
        req.headers.accept.includes('text/event-stream'));

    if (!message) {
      res.status(400).json({ error: 'Please enter a question for Sensei-AI.' });
      return;
    }
    if (message.length > 600) {
      res.status(400).json({ error: 'Question is too long (maximum 600 characters).' });
      return;
    }

    // Keep last 4 turns to stay fast & protect student free-tier token budget
    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const safeHistory: ChatTurn[] = rawHistory
      .filter(
        (item): item is ChatTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'assistant') &&
          typeof (item as ChatTurn).content === 'string' &&
          (item as ChatTurn).content.trim().length > 0
      )
      .slice(-4)
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 500),
      }));

    // 1) Serve from server cache immediately (0 API quota used!)
    const cacheKey = normalizeCacheKey(message, safeHistory);
    const cachedReply = getCachedReply(cacheKey);
    if (cachedReply) {
      if (wantsStream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.write(`data: ${JSON.stringify({ delta: cachedReply })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true, cached: true, model: CHAT_MODEL })}\n\n`);
        res.end();
      } else {
        res.json({ reply: cachedReply, cached: true, model: CHAT_MODEL });
      }
      return;
    }

    // 2) Protect free-tier quota from spam/bursts
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(chatRateBuckets, ip, 60_000, 10, 50);
    if (!limitCheck.allowed) {
      res.status(429).json({
        error: `Sensei-AI is pacing requests to save quota. Please wait ${limitCheck.retryAfterSec}s and try again.`,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live Sensei-AI answers.',
      });
      return;
    }

    const contents = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      })),
      {
        role: 'user',
        parts: [{ text: message }],
      },
    ];

    try {
      const systemInstruction = getSystemInstruction();

      if (wantsStream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();

        const stream = await ai.models.generateContentStream({
          model: CHAT_MODEL,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        });

        let fullReply = '';
        for await (const chunk of stream) {
          const piece = chunk.text ?? '';
          if (piece) {
            fullReply += piece;
            res.write(`data: ${JSON.stringify({ delta: piece })}\n\n`);
          }
        }

        const finalText = fullReply.trim();
        if (!finalText) {
          res.write(
            `data: ${JSON.stringify({
              error: 'Sensei-AI received an empty response. Please try again.',
            })}\n\n`
          );
        } else {
          setCachedReply(cacheKey, finalText);
          res.write(
            `data: ${JSON.stringify({ done: true, cached: false, model: CHAT_MODEL })}\n\n`
          );
        }
        res.end();
        return;
      }

      const response = await ai.models.generateContent({
        model: CHAT_MODEL,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Sensei-AI received an empty response. Please try again.' });
        return;
      }

      setCachedReply(cacheKey, reply);
      res.json({
        reply,
        cached: false,
        model: CHAT_MODEL,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown upstream error';
      console.error(`[Sensei-AI] Gemini error (${CHAT_MODEL}):`, errMsg);
      const status =
        errMsg.includes('403') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('API_KEY_INVALID')
          ? 401
          : errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      const friendlyError =
        status === 401
          ? 'API key was rejected by Gemini. Please verify GEMINI_API_KEY in Settings > Secrets.'
          : status === 429
            ? 'Free-tier rate limit reached right now. Wait a few seconds and try asking again.'
            : 'Sensei-AI could not reach the model right now. Please retry in a moment.';

      if (wantsStream && res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: friendlyError })}\n\n`);
        res.end();
      } else {
        res.status(status).json({ error: friendlyError });
      }
    }
  });

  // Consent-first AI message polisher for the Contact form (only polishes text the visitor already typed)
  app.post('/api/contact/polish', async (req, res) => {
    const body = req.body as {
      draft?: unknown;
      topic?: unknown;
      name?: unknown;
    };

    const draft = typeof body?.draft === 'string' ? body.draft.trim() : '';
    const topic = stripHeaderBreaks(typeof body?.topic === 'string' ? body.topic : 'General Inquiry').slice(0, 80);
    const senderName = stripHeaderBreaks(typeof body?.name === 'string' ? body.name : '').slice(0, 80);

    if (draft.length < 3) {
      res.status(400).json({ error: 'Write a quick message first so Sensei-AI can polish it.' });
      return;
    }
    if (draft.length > 2000) {
      res.status(400).json({ error: 'Draft is too long to polish (maximum 2,000 characters).' });
      return;
    }

    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(polishRateBuckets, ip, 60_000, 10, 40);
    if (!limitCheck.allowed) {
      res.status(429).json({
        error: `Please wait ${limitCheck.retryAfterSec}s before polishing another message.`,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Sensei-AI polishing requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const promptLines = [
        `Topic selected by visitor: ${topic || 'General Inquiry'}`,
        senderName ? `Visitor name: ${senderName}` : '',
        'Visitor draft to polish:',
        draft,
      ].filter(Boolean);

      const response = await ai.models.generateContent({
        model: CHAT_MODEL,
        contents: promptLines.join('\n'),
        config: {
          systemInstruction: [
            'You are helping a visitor on Tarun’s AI & Data Science portfolio polish the contact message they already wrote.',
            'Rules:',
            '1. Rewrite ONLY the visitor’s draft into a clear, natural, polite, and concise message addressed to Tarun.',
            '2. Preserve every fact, question, and intention from their draft. NEVER invent new claims, dates, company names, links, or job titles they did not write.',
            '3. Even if the draft is very short (a single phrase or sentence), polish its grammar, clarity, and warmth cleanly without padding it into fake details.',
            '4. Return plain message body text ONLY — no subject line, no markdown asterisks (**), no surrounding quotes, and no commentary.',
            '5. Keep the same language the visitor wrote in.',
          ].join('\n'),
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const rawPolished = (response.text ?? '').trim();
      const polished = rawPolished
        .replace(/^```[\w-]*\s*\n?/, '')
        .replace(/\n?```$/, '')
        .replace(/^["“]([\s\S]*)["”]$/, '$1')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .trim();

      if (!polished) {
        res.status(502).json({ error: 'Sensei-AI could not generate a polished version. Please retry.' });
        return;
      }

      res.json({
        polished: polished.slice(0, 2000),
        model: CHAT_MODEL,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown upstream error';
      console.error('[Contact Polish] Gemini error:', errMsg);
      const status =
        errMsg.includes('403') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('API_KEY_INVALID')
          ? 401
          : errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({
        error:
          status === 429
            ? 'Free-tier AI rate limit reached. Wait a few seconds and try again.'
            : 'Could not reach Sensei-AI right now. You can still send your message directly.',
      });
    }
  });

  app.post('/api/contact', async (req, res) => {
    const body = req.body as {
      name?: unknown;
      email?: unknown;
      topic?: unknown;
      message?: unknown;
      website?: unknown;
    };

    // Silent honeypot check for automated spam bots
    const honeypot = typeof body?.website === 'string' ? body.website.trim() : '';
    if (honeypot.length > 0) {
      res.status(200).json({
        ok: true,
        delivered: true,
        deliveryMethod: 'filtered',
        id: `INQ-${Date.now().toString(36).toUpperCase()}`,
        receivedAt: new Date().toISOString(),
        message: 'Thank you! Your message has been received.',
      });
      return;
    }

    const name = stripHeaderBreaks(typeof body?.name === 'string' ? body.name : '');
    const email = stripHeaderBreaks(typeof body?.email === 'string' ? body.email : '');
    const topic =
      stripHeaderBreaks(typeof body?.topic === 'string' ? body.topic : 'General Inquiry').slice(0, 80) ||
      'General Inquiry';
    const message = typeof body?.message === 'string' ? body.message.replace(/\0/g, '').trim() : '';

    if (name.length < 2 || name.length > 100) {
      res.status(400).json({ error: 'Please provide your name (2–100 characters).' });
      return;
    }
    if (!isValidEmail(email) || email.length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: 'Please write a message between 10 and 2,000 characters.' });
      return;
    }

    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(contactRateBuckets, ip, 10 * 60_000, 4, 12);
    if (!limitCheck.allowed) {
      res.status(429).json({
        error: `Too many messages sent recently. Please wait ${limitCheck.retryAfterSec}s before sending another.`,
      });
      return;
    }

    const inquiryId = `INQ-${Date.now().toString(36).toUpperCase()}`;
    const receivedAt = new Date().toISOString();
    const requestOrigin =
      (typeof req.headers.origin === 'string' && req.headers.origin) ||
      `${req.protocol}://${req.get('host') || 'localhost:3000'}`;

    const delivery = await deliverContactEmail(
      { id: inquiryId, name, email, topic, message, receivedAt },
      requestOrigin
    );

    const record: ContactRecord = {
      id: inquiryId,
      name,
      email,
      topic,
      message,
      receivedAt,
      deliveryMethod: delivery.method,
      delivered: delivery.delivered,
    };

    inquiries.unshift(record);
    if (inquiries.length > MAX_INQUIRIES) {
      inquiries.pop();
    }

    const recipient = getContactRecipientEmail();

    if (delivery.delivered) {
      const activationNote = delivery.needsActivation
        ? ` Note for Tarun: check ${recipient} once to confirm FormSubmit activation so all future inquiries arrive automatically.`
        : '';
      res.status(201).json({
        ok: true,
        delivered: true,
        deliveryMethod: delivery.method,
        needsActivation: Boolean(delivery.needsActivation),
        id: record.id,
        receivedAt: record.receivedAt,
        message: `Message sent to ${recipient} (${record.id}). Tarun can reply directly to ${record.email}.${activationNote}`,
      });
      return;
    }

    res.status(202).json({
      ok: true,
      delivered: false,
      deliveryMethod: 'mailto-fallback',
      canTryBrowserRelay: true,
      recipient,
      id: record.id,
      receivedAt: record.receivedAt,
      message: `Inquiry ${record.id} was validated, but the outbound email gateway could not be reached from this environment. Use the one-click Email App button below to send straight to ${recipient}.`,
    });
  });

  const distDir = resolve(__dirname, 'dist');
  const distIndex = resolve(distDir, 'index.html');
  const distSw = resolve(distDir, 'sw.js');
  const distRegisterSw = resolve(distDir, 'registerSW.js');
  const serveBuiltDist = existsSync(distIndex) && (IS_PROD || hasFreshDistBuild(distDir));

  // In production, serve the built PWA service worker files.
  // In non-production preview mode, serve a safe self-unregistering cleanup SW
  // so Workbox precaches never freeze the preview iframe on an old build.
  const DEV_KILL_SW = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {}
    try {
      await self.registration.unregister();
    } catch {}
  })());
});
`.trim();

  const DEV_UNREGISTER_SW = `
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const r of regs) r.unregister();
  }).catch(() => {});
}
if ('caches' in window) {
  caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
}
`.trim();

  app.get('/sw.js', (_req, res) => {
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (IS_PROD && existsSync(distSw)) {
      res.sendFile(distSw, (err) => {
        if (err && !res.headersSent) {
          res.status(200).send(DEV_KILL_SW);
        }
      });
      return;
    }
    res.status(200).send(DEV_KILL_SW);
  });

  app.get('/registerSW.js', (_req, res) => {
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (IS_PROD && existsSync(distRegisterSw)) {
      res.sendFile(distRegisterSw, (err) => {
        if (err && !res.headersSent) {
          res.status(200).send('// Service worker temporarily rebuilding\n');
        }
      });
      return;
    }
    res.status(200).send(DEV_UNREGISTER_SW);
  });

  if (!serveBuiltDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    let cachedPreviewHtml = '';
    let cachedPreviewMtime = 0;
    const sendPreviewOrProdIndex = (res: express.Response) => {
      if (!existsSync(distIndex)) {
        res.setHeader('Retry-After', '2');
        res.status(503).type('text/plain').send('Building preview, please refresh in a moment.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      if (IS_PROD) {
        res.sendFile(distIndex, (err) => {
          if (err && !res.headersSent) {
            res.setHeader('Retry-After', '2');
            res.status(503).type('text/plain').send('Building preview, please refresh in a moment.');
          }
        });
        return;
      }
      try {
        const mtime = statSync(distIndex).mtimeMs;
        if (!cachedPreviewHtml || mtime !== cachedPreviewMtime) {
          cachedPreviewHtml = readFileSync(distIndex, 'utf-8')
            .replace(/<script id="vite-plugin-pwa:register-sw"[^>]*><\/script>/gi, '')
            .replace(/<link rel="manifest" href="\/manifest\.webmanifest">/gi, '');
          cachedPreviewMtime = mtime;
        }
        res.type('html').send(cachedPreviewHtml);
      } catch {
        res.sendFile(distIndex);
      }
    };

    if (!IS_PROD) {
      app.get(['/', '/index.html'], (_req, res) => {
        sendPreviewOrProdIndex(res);
      });
    }

    app.use(
      express.static(distDir, {
        maxAge: '30d',
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${resolve(distDir, 'assets')}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      // Never serve index.html (text/html) for service workers, scripts, or static assets
      const lowerPath = req.path.toLowerCase();
      if (
        lowerPath === '/sw.js' ||
        lowerPath === '/registersw.js' ||
        lowerPath.startsWith('/assets/') ||
        /\.(?:js|mjs|css|map|png|jpg|jpeg|webp|svg|ico|json|webmanifest|pdf|mp3|woff2?)$/.test(
          lowerPath
        )
      ) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      sendPreviewOrProdIndex(res);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Sensei-AI server running on http://0.0.0.0:${PORT} (${CHAT_MODEL}, mode=${serveBuiltDist ? 'bundled-static' : 'vite-dev'})`
    );
  });
}

function getLatestMtimeMs(targetPath: string): number {
  if (!existsSync(targetPath)) return 0;
  try {
    const st = statSync(targetPath);
    if (!st.isDirectory()) return st.mtimeMs;
    let latest = st.mtimeMs;
    for (const entry of readdirSync(targetPath, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') {
        continue;
      }
      const childTime = getLatestMtimeMs(resolve(targetPath, entry.name));
      if (childTime > latest) latest = childTime;
    }
    return latest;
  } catch {
    return 0;
  }
}

function hasFreshDistBuild(distDir: string): boolean {
  const distIndex = resolve(distDir, 'index.html');
  if (!existsSync(distIndex)) return false;
  try {
    const distTime = statSync(distIndex).mtimeMs;
    const latestSourceTime = Math.max(
      getLatestMtimeMs(resolve(__dirname, 'src')),
      getLatestMtimeMs(resolve(__dirname, 'index.html')),
      getLatestMtimeMs(resolve(__dirname, 'vite.config.ts')),
      getLatestMtimeMs(resolve(__dirname, 'profile_report.json'))
    );
    return distTime >= latestSourceTime;
  } catch {
    return false;
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

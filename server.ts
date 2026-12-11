import express from 'express';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const CHAT_MODEL = 'gemini-3.5-flash-lite';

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
}

interface CacheEntry {
  reply: string;
  expiresAt: number;
}

interface RateBucket {
  minuteWindowStart: number;
  minuteCount: number;
  hourWindowStart: number;
  hourCount: number;
}

const inquiries: ContactRecord[] = [];
const MAX_INQUIRIES = 200;

// In-memory LRU TTL cache to save free-tier Gemini API quota on repeated/common questions
const responseCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const CACHE_MAX_ENTRIES = 150;

// Gentle per-IP rate limiter for live uncached Gemini calls
const rateBuckets = new Map<string, RateBucket>();
const MAX_LIVE_PER_MINUTE = 10;
const MAX_LIVE_PER_HOUR = 50;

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
  // Refresh LRU order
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

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const existing = rateBuckets.get(clientKey);
  const bucket: RateBucket = existing ?? {
    minuteWindowStart: now,
    minuteCount: 0,
    hourWindowStart: now,
    hourCount: 0,
  };

  if (now - bucket.minuteWindowStart >= 60_000) {
    bucket.minuteWindowStart = now;
    bucket.minuteCount = 0;
  }
  if (now - bucket.hourWindowStart >= 3_600_000) {
    bucket.hourWindowStart = now;
    bucket.hourCount = 0;
  }

  if (bucket.minuteCount >= MAX_LIVE_PER_MINUTE) {
    const wait = Math.max(5, Math.ceil((60_000 - (now - bucket.minuteWindowStart)) / 1000));
    rateBuckets.set(clientKey, bucket);
    return { allowed: false, retryAfterSec: wait };
  }
  if (bucket.hourCount >= MAX_LIVE_PER_HOUR) {
    const wait = Math.max(60, Math.ceil((3_600_000 - (now - bucket.hourWindowStart)) / 1000));
    rateBuckets.set(clientKey, bucket);
    return { allowed: false, retryAfterSec: wait };
  }

  bucket.minuteCount += 1;
  bucket.hourCount += 1;
  rateBuckets.set(clientKey, bucket);
  return { allowed: true };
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
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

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
      fastapiMirrorAvailable: true,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/profile', (_req, res) => {
    try {
      const profile = loadProfileReport();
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
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'local';
    const limitCheck = checkRateLimit(ip);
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

  app.post('/api/contact', (req, res) => {
    const body = req.body as {
      name?: unknown;
      email?: unknown;
      topic?: unknown;
      message?: unknown;
    };

    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const topic = typeof body?.topic === 'string' ? body.topic.trim() : 'General Inquiry';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 100) {
      res.status(400).json({ error: 'Please provide your name (2–100 characters).' });
      return;
    }
    if (!isValidEmail(email) || email.length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: 'Please write a short message (10–2,000 characters).' });
      return;
    }

    const record: ContactRecord = {
      id: `INQ-${Date.now().toString(36).toUpperCase()}`,
      name,
      email,
      topic: topic.slice(0, 80) || 'General Inquiry',
      message,
      receivedAt: new Date().toISOString(),
    };

    inquiries.unshift(record);
    if (inquiries.length > MAX_INQUIRIES) {
      inquiries.pop();
    }

    res.status(201).json({
      ok: true,
      id: record.id,
      receivedAt: record.receivedAt,
      message: `Inquiry ${record.id} received. Tarun will reply to ${record.email}.`,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sensei-AI server running on http://0.0.0.0:${PORT} (${CHAT_MODEL})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

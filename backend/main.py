"""
Tarun's Portfolio & Sensei-AI — FastAPI Backend Service
-------------------------------------------------------
Parity-matched Python FastAPI backend exposing the exact same REST & SSE contract
as the live preview server:
  - GET  /api/health
  - GET  /api/profile
  - POST /api/chat           (Fast free-tier Gemini 3.5 Flash Lite + caching + rate limiting + SSE)
  - POST /api/contact/polish (Consent-first AI draft polisher for the contact box)
  - POST /api/contact        (Pydantic-validated inquiry submission)

Run locally:
  pip install -r backend/requirements.txt
  export GEMINI_API_KEY="your-key-here"
  uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
"""

from __future__ import annotations

import json
import os
import re
import time
from collections import OrderedDict
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from google import genai
from google.genai import types
from pydantic import BaseModel, EmailStr, Field

load_dotenv()

ROOT_DIR = Path(__file__).resolve().parent.parent
PROFILE_PATH = ROOT_DIR / "profile_report.json"
CHAT_MODEL = "gemini-3.5-flash-lite"

CACHE_TTL_SEC = 3600
CACHE_MAX_ENTRIES = 150
MAX_LIVE_PER_MINUTE = 10
MAX_LIVE_PER_HOUR = 50

app = FastAPI(
    title="Tarun Portfolio & Sensei-AI API",
    version="2.0.0",
    description="FastAPI backend powering Tarun's portfolio data, fast quota-efficient Sensei-AI chat, and contact inquiries.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Accept"],
)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=500)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=600)
    history: list[ChatTurn] = Field(default_factory=list, max_length=4)


class ChatResponse(BaseModel):
    reply: str
    cached: bool = False
    model: str


class PolishRequest(BaseModel):
    draft: str = Field(..., min_length=10, max_length=2000)
    topic: str = Field(default="General Inquiry", max_length=80)
    name: str = Field(default="", max_length=80)


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    topic: str = Field(default="General Inquiry", max_length=80)
    message: str = Field(..., min_length=10, max_length=2000)
    website: str = Field(default="", max_length=100)


class ContactResponse(BaseModel):
    ok: bool
    id: str
    receivedAt: str
    message: str


inquiries_store: list[dict[str, str]] = []
response_cache: OrderedDict[str, tuple[str, float]] = OrderedDict()
rate_buckets: dict[str, dict[str, float]] = {}


def load_profile_report() -> dict:
    if not PROFILE_PATH.exists():
        raise FileNotFoundError(f"Profile report not found at {PROFILE_PATH}")
    with PROFILE_PATH.open("r", encoding="utf-8") as fp:
        return json.load(fp)


def build_compact_system_instruction(profile: dict) -> str:
    meta = profile.get("meta", {})
    featured = profile.get("featuredProjects", [])
    archive = profile.get("archiveGroups", [])
    experience = profile.get("experience", [])
    certs = profile.get("certifications", [])
    research = profile.get("researchInterests", [])
    tiers = profile.get("skillTiers", [])

    lines = [
        "You are Sensei-AI, Tarun's smart, personable AI mentor and interactive assistant on his portfolio website.",
        "Rules:",
        '1. ALWAYS refer to the portfolio owner as "Tarun" (only use "Tarun Singh" if explicitly asked).',
        "2. Focus primarily on Tarun's 17 projects, internships, education, skills, and CS/AI/ML concepts. Do NOT mention Kyoto or Japan unless the user explicitly asks about Japan, anime, Japanese language, or hobbies.",
        "3. Match the user's tone (professional for recruiters, playful for casual visitors). If someone is rude, kindly say we are here to spread love, not hate, and crack a quick lighthearted joke.",
        "4. Write clean plain text only — no Markdown bold asterisks (**) or headings (#). Aim for 60-120 words.",
        "5. Answer strictly from verified facts below; Tarun has 0 published research papers yet, and advanced optimization topics are mathematical study areas, not commercial experience.",
        "6. Reply in English by default; switch to natural Japanese script only when explicitly asked to speak Japanese.",
        "",
        f"OWNER: Tarun (full name only if asked: {meta.get('displayName', 'Tarun Singh')})",
        f"EDUCATION: {meta.get('degree', '')}, {meta.get('institution', '')}, Graduation {meta.get('graduationYear', '')}, CGPA {meta.get('cgpa', '')}",
        f"LOCATION: {meta.get('location', '')} | EMAIL: {meta.get('email', '')} | GITHUB: {meta.get('github', '')}",
        "PUBLISHED PAPERS: None yet (0 published papers).",
        "",
        "EXPERIENCE & EDUCATION:",
        *[f"- {e['title']} @ {e['org']} ({e['period']}): {' '.join(e['bullets'])}" for e in experience],
        "",
        "FEATURED PROJECTS (01-05):",
        *[
            f"- {p['number']}. {p['title']}: {p['summary']}"
            + (f" Metrics: {'; '.join(p.get('metrics', []))}." if p.get("metrics") else "")
            for p in featured
        ],
        "",
        "ADDITIONAL PROJECTS (06-17):",
        *[
            f"- {g['label']}: "
            + "; ".join(f"{p['number']}. {p['title']} ({p['summary']})" for p in g["projects"])
            for g in archive
        ],
        "",
        "SKILLS (8 CATEGORIES):",
        *[
            f"- {c['number']}. {c['title']} [{t['tierLabel']}]: "
            + " | ".join(
                f"{g['heading']}{' [Mathematical Study Only]' if g.get('studyOnly') else ''}: {', '.join(g['items'])}"
                for g in c["groups"]
            )
            for t in tiers
            for c in t["categories"]
        ],
        "",
        "UNDERGRADUATE RESEARCH INTERESTS (5 AREAS, ONGOING STUDY ONLY):",
        *[f"- {r['number']}. {r['title']}: {r['summary']}" for r in research],
        "",
        "CERTIFICATIONS & ACHIEVEMENTS:",
        *[f"- {c['title']} ({c['org']}): {c['detail']}" for c in certs],
    ]
    return "\n".join(lines)


def make_cache_key(message: str, history: list[ChatTurn]) -> str:
    norm = re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", message.lower())).strip()
    prev = re.sub(r"\s+", " ", history[-1].content.lower())[:80] if history else ""
    return f"{norm}::{prev}"


def get_cached_reply(key: str) -> str | None:
    item = response_cache.get(key)
    if not item:
        return None
    reply, expires = item
    if time.time() > expires:
        response_cache.pop(key, None)
        return None
    response_cache.move_to_end(key)
    return reply


def put_cached_reply(key: str, reply: str) -> None:
    if len(response_cache) >= CACHE_MAX_ENTRIES:
        response_cache.popitem(last=False)
    response_cache[key] = (reply, time.time() + CACHE_TTL_SEC)


def check_rate_limit(ip: str) -> tuple[bool, int]:
    now = time.time()
    bucket = rate_buckets.setdefault(
        ip,
        {"m_start": now, "m_count": 0, "h_start": now, "h_count": 0},
    )
    if now - bucket["m_start"] >= 60:
        bucket["m_start"] = now
        bucket["m_count"] = 0
    if now - bucket["h_start"] >= 3600:
        bucket["h_start"] = now
        bucket["h_count"] = 0

    if bucket["m_count"] >= MAX_LIVE_PER_MINUTE:
        return False, max(5, int(60 - (now - bucket["m_start"])))
    if bucket["h_count"] >= MAX_LIVE_PER_HOUR:
        return False, max(60, int(3600 - (now - bucket["h_start"])))

    bucket["m_count"] += 1
    bucket["h_count"] += 1
    return True, 0


@app.get("/api/health")
async def health() -> dict[str, object]:
    return {
        "status": "ok",
        "runtime": "fastapi-python",
        "model": CHAT_MODEL,
        "cachedReplies": len(response_cache),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/profile")
async def get_profile() -> dict:
    try:
        return load_profile_report()
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unable to load profile report.") from exc


@app.post("/api/chat")
async def chat_with_sensei_ai(payload: ChatRequest, request: Request):
    wants_stream = (
        request.query_params.get("stream") == "1"
        or "text/event-stream" in request.headers.get("accept", "")
    )
    safe_history = payload.history[-4:]
    cache_key = make_cache_key(payload.message, safe_history)
    cached = get_cached_reply(cache_key)

    if cached is not None:
        if wants_stream:
            def cached_gen():
                yield f"data: {json.dumps({'delta': cached})}\n\n"
                yield f"data: {json.dumps({'done': True, 'cached': True, 'model': CHAT_MODEL})}\n\n"

            return StreamingResponse(cached_gen(), media_type="text/event-stream")
        return ChatResponse(reply=cached, cached=True, model=CHAT_MODEL)

    ip = request.client.host if request.client else "local"
    allowed, wait_sec = check_rate_limit(ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Sensei-AI is pacing requests to save quota. Please wait {wait_sec}s and try again.",
        )

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured in the server environment.",
        )

    profile = load_profile_report()
    system_instruction = build_compact_system_instruction(profile)
    client = genai.Client(api_key=api_key)

    contents: list[types.Content] = [
        types.Content(
            role="model" if turn.role == "assistant" else "user",
            parts=[types.Part.from_text(text=turn.content.strip())],
        )
        for turn in safe_history
    ]
    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=payload.message.strip())],
        )
    )

    config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.MINIMAL),
    )

    if wants_stream:
        def event_stream():
            parts: list[str] = []
            try:
                for chunk in client.models.generate_content_stream(
                    model=CHAT_MODEL, contents=contents, config=config
                ):
                    text = chunk.text or ""
                    if text:
                        parts.append(text)
                        yield f"data: {json.dumps({'delta': text})}\n\n"
                final_text = "".join(parts).strip()
                if final_text:
                    put_cached_reply(cache_key, final_text)
                    yield f"data: {json.dumps({'done': True, 'cached': False, 'model': CHAT_MODEL})}\n\n"
                else:
                    yield f"data: {json.dumps({'error': 'Sensei-AI received an empty response.'})}\n\n"
            except Exception:
                yield f"data: {json.dumps({'error': 'Sensei-AI could not reach the Gemini API right now.'})}\n\n"

        return StreamingResponse(event_stream(), media_type="text/event-stream")

    try:
        response = client.models.generate_content(
            model=CHAT_MODEL,
            contents=contents,
            config=config,
        )
        reply = (response.text or "").strip()
        if not reply:
            raise HTTPException(status_code=502, detail="Model returned an empty response.")
        put_cached_reply(cache_key, reply)
        return ChatResponse(reply=reply, cached=False, model=CHAT_MODEL)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Sensei-AI could not reach the Gemini API right now.",
        ) from exc


@app.post("/api/contact/polish")
async def polish_contact_draft(payload: PolishRequest, request: Request) -> dict[str, str]:
    ip = request.client.host if request.client else "local"
    allowed, wait_sec = check_rate_limit(ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Please wait {wait_sec}s before polishing another draft.",
        )

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured in the server environment.",
        )

    client = genai.Client(api_key=api_key)
    prompt = f"Topic: {payload.topic}\nVisitor: {payload.name}\nDraft:\n{payload.draft.strip()}"
    config = types.GenerateContentConfig(
        system_instruction=(
            "Rewrite ONLY the visitor's contact message draft into a clean, natural, polite message "
            "addressed to Tarun. Preserve their exact intent and facts without inventing new details. "
            "Return plain text body only (no subject line, no markdown, no surrounding quotes)."
        ),
        thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.MINIMAL),
    )
    try:
        response = client.models.generate_content(model=CHAT_MODEL, contents=prompt, config=config)
        polished = (response.text or "").strip()
        if not polished:
            raise HTTPException(status_code=502, detail="Model returned an empty polish response.")
        return {"polished": polished[:2000], "model": CHAT_MODEL}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not reach Gemini right now.") from exc


@app.post("/api/contact", response_model=ContactResponse, status_code=201)
async def submit_contact(payload: ContactRequest) -> ContactResponse:
    inquiry_id = f"INQ-{hex(int(time.time() * 1000))[2:].upper()}"
    received_at = datetime.now(timezone.utc).isoformat()
    if payload.website.strip():
        return ContactResponse(
            ok=True,
            id=inquiry_id,
            receivedAt=received_at,
            message="Thank you! Your message has been received.",
        )

    clean_name = re.sub(r"[\r\n\x00-\x1f]+", " ", payload.name).strip()
    clean_topic = re.sub(r"[\r\n\x00-\x1f]+", " ", payload.topic).strip() or "General Inquiry"
    record = {
        "id": inquiry_id,
        "name": clean_name,
        "email": str(payload.email),
        "topic": clean_topic,
        "message": payload.message.strip(),
        "receivedAt": received_at,
    }
    inquiries_store.insert(0, record)
    if len(inquiries_store) > 200:
        inquiries_store.pop()

    return ContactResponse(
        ok=True,
        id=inquiry_id,
        receivedAt=received_at,
        message=f"Inquiry {inquiry_id} received. Tarun will reply to {record['email']}.",
    )

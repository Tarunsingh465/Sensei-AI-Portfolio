import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FeaturedProject, ProfileReport } from '../types/profile';
import { triggerNeuronWave } from '../utils/neuronWave';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  profile: ProfileReport;
  isDark: boolean;
  onSelectProject: (project: FeaturedProject) => void;
  onNavigate: (target: string) => void;
  onOpenAboutPage: () => void;
  onToggleTheme: () => void;
  onReplayIntro: () => void;
  onAskBot: (prompt?: string) => void;
}

interface PaletteItem {
  id: string;
  group: 'Projects' | 'Archive' | 'Skills' | 'Sections' | 'Actions';
  title: string;
  subtitle: string;
  keywords: string;
  badge?: string;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  profile,
  isDark,
  onSelectProject,
  onNavigate,
  onOpenAboutPage,
  onToggleTheme,
  onReplayIntro,
  onAskBot,
}) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];

    // 1. Flagship Projects (01–05) -> open interactive case study directly
    for (const p of profile.featuredProjects) {
      list.push({
        id: `feat-${p.id}`,
        group: 'Projects',
        title: `${p.number}. ${p.title}`,
        subtitle: p.category,
        badge: 'Case Study',
        keywords: `${p.title} ${p.category} ${p.summary} ${p.stack.join(' ')}`,
        run: () => {
          triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
          onSelectProject(p);
        },
      });
    }

    // 2. Quick Actions
    list.push(
      {
        id: 'act-bot',
        group: 'Actions',
        title: `Ask ${profile.bot.name}`,
        subtitle: 'Open Tarun’s interactive AI assistant',
        badge: 'AI Chat',
        keywords: 'sensei ai chatbot chat assistant question help',
        run: () => onAskBot(),
      },
      {
        id: 'act-resume',
        group: 'Actions',
        title: 'Download Resume PDF',
        subtitle: profile.meta.resumeFilename,
        badge: 'PDF',
        keywords: 'resume cv pdf download hiring recruiter',
        run: () => {
          const a = document.createElement('a');
          a.href = profile.meta.resumeUrl;
          a.download = profile.meta.resumeFilename;
          document.body.appendChild(a);
          a.click();
          a.remove();
        },
      },
      {
        id: 'act-theme',
        group: 'Actions',
        title: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: isDark ? 'Sakura Daylight theme' : 'Indigo Night theme with snowfall',
        badge: 'Theme',
        keywords: 'dark light theme appearance night day mode',
        run: () => onToggleTheme(),
      },
      {
        id: 'act-intro',
        group: 'Actions',
        title: 'Replay Torii Gate Entrance',
        subtitle: 'Revisit the interactive DSLR Torii gate animation',
        badge: 'Intro',
        keywords: 'torii gate intro animation replay kyoto entrance',
        run: () => onReplayIntro(),
      }
    );

    // 3. Portfolio Sections
    list.push(
      {
        id: 'sec-about',
        group: 'Sections',
        title: 'About Sensei',
        subtitle: 'Journey, background & recruiter snapshot',
        keywords: 'about sensei journey story bio background',
        run: () => onOpenAboutPage(),
      },
      {
        id: 'sec-skills',
        group: 'Sections',
        title: 'Skills & Specializations',
        subtitle: '8 structured technical domains across AI, ML & Math',
        keywords: 'skills stack python pytorch fastapi ml math optimization',
        run: () => onNavigate('skills'),
      },
      {
        id: 'sec-projects',
        group: 'Sections',
        title: 'All 17 Projects',
        subtitle: 'Featured systems & complete project archive',
        keywords: 'projects portfolio systems work github',
        run: () => onNavigate('projects'),
      },
      {
        id: 'sec-exp',
        group: 'Sections',
        title: 'Experience & Education',
        subtitle: 'AlphaInfo Lab, Alfido Tech & IPS Academy Indore',
        keywords: 'experience internship alphainfo alfido ips academy education',
        run: () => onNavigate('experience'),
      },
      {
        id: 'sec-research',
        group: 'Sections',
        title: 'Research Observatory',
        subtitle: '8 research areas · ML Optimization Paper, Activation Functions, Hash ML & QML',
        keywords: 'research optimization discrete continuous activation function hash bitcoin cryptography qml quantum drift xai rag',
        run: () => onNavigate('research'),
      },
      {
        id: 'sec-contact',
        group: 'Sections',
        title: 'Contact Tarun',
        subtitle: profile.meta.email,
        keywords: 'contact email message hire reach out linkedin github',
        run: () => onNavigate('contact'),
      }
    );

    // 4. 8 Skill Domains
    for (const tier of profile.skillTiers) {
      for (const cat of tier.categories) {
        const allItems = cat.groups.flatMap((g) => g.items).join(' ');
        list.push({
          id: `skill-${cat.id}`,
          group: 'Skills',
          title: `${cat.number}. ${cat.title}`,
          subtitle: cat.summary,
          badge: cat.badge,
          keywords: `${cat.title} ${cat.summary} ${allItems}`,
          run: () => onNavigate('skills'),
        });
      }
    }

    // 5. Archive Projects (06–17)
    for (const grp of profile.archiveGroups) {
      for (const p of grp.projects) {
        list.push({
          id: `arch-${p.number}`,
          group: 'Archive',
          title: `${p.number}. ${p.title}`,
          subtitle: `${grp.label} · ${p.summary}`,
          badge: 'Archive',
          keywords: `${p.title} ${p.summary} ${grp.label} ${p.stack.join(' ')}`,
          run: () => onNavigate('projects'),
        });
      }
    }

    return list;
  }, [
    profile,
    isDark,
    onSelectProject,
    onNavigate,
    onOpenAboutPage,
    onToggleTheme,
    onReplayIntro,
    onAskBot,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Curated compact default view: flagship projects + key actions + main sections
      return items.filter(
        (item) =>
          item.group === 'Projects' || item.group === 'Actions' || item.group === 'Sections'
      );
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    const matches = items.filter((item) => {
      const hay = `${item.title} ${item.subtitle} ${item.keywords} ${item.group}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
    return matches;
  }, [items, query]);

  const trimmedQuery = query.trim();
  const hasAskFallback = trimmedQuery.length >= 2;
  const totalCount = filtered.length + (hasAskFallback ? 1 : 0);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-palette-idx="${activeIdx}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  if (!open) return null;

  const executeIndex = (idx: number) => {
    if (idx < filtered.length) {
      const picked = filtered[idx];
      onClose();
      picked.run();
      return;
    }
    if (hasAskFallback && idx === filtered.length) {
      const prompt = trimmedQuery;
      onClose();
      onAskBot(prompt);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (totalCount > 0) setActiveIdx((prev) => (prev + 1) % totalCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (totalCount > 0) setActiveIdx((prev) => (prev - 1 + totalCount) % totalCount);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (totalCount > 0) executeIndex(activeIdx);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick search and navigation palette"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[170] flex items-start justify-center bg-black/55 px-3 pt-[max(14px,env(safe-area-inset-top,0px))] backdrop-blur-sm sm:pt-[13vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pixel-reveal flex max-h-[82dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[6px_6px_0_#FF9AD5] sm:max-h-[76vh]">
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 border-b-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 py-3 dark:bg-[#131C35]">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0 text-[var(--rose)]"
          >
            <circle cx="11" cy="11" r="7.5" />
            <path d="m20 20-3.8-3.8" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 17 projects, skills, sections, or ask Sensei-AI..."
            aria-label="Search portfolio or ask Sensei-AI"
            className="h-10 flex-1 bg-transparent text-[16px] font-semibold text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:h-9 sm:text-[15px]"
          />
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[44px] rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1 font-mono-num text-[11px] font-bold text-[var(--ink-muted)] hover:border-[var(--sakura)] hover:text-[var(--ink)] sm:min-h-0 sm:min-w-0"
          >
            ESC
          </button>
        </div>

        {/* Scrollable Results List */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2.5">
          {filtered.length === 0 && !hasAskFallback && (
            <p className="px-4 py-8 text-center text-sm font-semibold text-[var(--ink-muted)]">
              No matching items found. Keep typing to ask {profile.bot.name} directly!
            </p>
          )}

          {filtered.map((item, idx) => {
            const active = idx === activeIdx;
            const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
            const showGroupHeader = item.group !== prevGroup;

            return (
              <React.Fragment key={item.id}>
                {showGroupHeader && (
                  <p className="px-3 pt-2.5 pb-1 font-mono-num text-[10.5px] font-extrabold tracking-widest text-[var(--rose)] uppercase">
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  data-palette-idx={idx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => executeIndex(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'bg-[#0B1020] text-[#FFF7FB] shadow-[2px_2px_0_#FF9AD5] dark:bg-[#23325A]'
                      : 'text-[var(--ink)] hover:bg-[var(--sodium-soft)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-ui text-[14px] font-semibold">
                      {item.title}
                    </p>
                    <p
                      className={`truncate text-xs ${
                        active ? 'text-[#E7D4E3]' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                  {item.badge && (
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 font-mono-num text-[10.5px] font-extrabold ${
                        active
                          ? 'border-[#FF9AD5] bg-[#FF9AD5] text-[#0B1020]'
                          : 'border-[var(--border-strong)]/40 bg-[var(--canvas)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}

          {hasAskFallback && (
            <div className="mt-2 border-t border-[var(--line)] pt-2">
              <p className="px-3 pb-1 font-mono-num text-[10.5px] font-extrabold tracking-widest text-[var(--rose)] uppercase">
                Live Assistant
              </p>
              <button
                type="button"
                data-palette-idx={filtered.length}
                onMouseEnter={() => setActiveIdx(filtered.length)}
                onClick={() => executeIndex(filtered.length)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  activeIdx === filtered.length
                    ? 'bg-[#0B1020] text-[#FFF7FB] shadow-[2px_2px_0_#FF9AD5] dark:bg-[#23325A]'
                    : 'text-[var(--ink)] hover:bg-[var(--sodium-soft)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-ui text-[14px] font-semibold">
                    Ask {profile.bot.name}: &ldquo;{trimmedQuery}&rdquo;
                  </p>
                  <p
                    className={`truncate text-xs ${
                      activeIdx === filtered.length ? 'text-[#E7D4E3]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    Open chat and get a fast live reply
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-[#FF9AD5] bg-[#FF9AD5] px-2 py-0.5 font-mono-num text-[10.5px] font-extrabold text-[#0B1020]">
                  Ask →
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Compact Footer Hint */}
        <div className="hidden items-center justify-between border-t border-[var(--line)] bg-[var(--canvas)] px-4 py-2 font-mono-num text-[11px] font-semibold text-[var(--ink-muted)] sm:flex">
          <span>↑↓ Navigate · Enter Select · Esc Close</span>
          <span>Ctrl+K / ⌘K anytime</span>
        </div>
      </div>
    </div>
  );
};

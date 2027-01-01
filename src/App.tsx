import React, { Suspense, useCallback, useEffect, useState } from 'react';
import bundledProfile from '../profile_report.json';
import { DynamicMetricStrip } from './components/DynamicMetricStrip';
import { ExperienceSection } from './components/ExperienceSection';
import { Footer } from './components/Footer';
import { Header, type ThemeMode } from './components/Header';
import { HeroAndAbout } from './components/HeroAndAbout';
import { PixelOverlays, type SakuraMode } from './components/PixelOverlays';
import { ProjectsSection } from './components/ProjectsSection';
import { OfflineIndicator } from './components/PWAControls';
import { ResearchInterestsSection } from './components/ResearchInterestsSection';
import { ResumeContact } from './components/ResumeContact';
import { ScrollReveal } from './components/ScrollReveal';
import { SenseiBot } from './components/SenseiBot';
import { TieredSkillsSection } from './components/TieredSkillsSection';
import { ToriiGateIntro3D } from './components/ToriiGateIntro3D';
import { PROJECT_VISUALS } from './data/projectVisuals';
import type {
  ExperienceItem,
  FeaturedProject,
  ProfileReport,
  ResearchInterest,
} from './types/profile';
import { japaneseAmbientAudio } from './utils/japaneseAmbientAudio';
import { triggerNeuronWave, triggerNeuronWaveFromEvent } from './utils/neuronWave';
import { initPerformanceTier } from './utils/performanceTier';
import { predecodeImageList, prefetchChunksOnIdle, runOncePrefetch } from './utils/prefetch';

const loadAboutSenseiPage = () =>
  import('./components/AboutSenseiPage').then((m) => ({ default: m.AboutSenseiPage }));
const loadProjectCaseStudy = () =>
  import('./components/ProjectCaseStudy').then((m) => ({ default: m.ProjectCaseStudy }));
const loadResearchObservatoryPage = () =>
  import('./components/ResearchObservatoryPage').then((m) => ({
    default: m.ResearchObservatoryPage,
  }));
const loadCommandPalette = () =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }));
const loadSenseiStudio = () => import('./components/SenseiStudioDashboard');

const AboutSenseiPage = React.lazy(loadAboutSenseiPage);
const ProjectCaseStudy = React.lazy(loadProjectCaseStudy);
const ResearchObservatoryPage = React.lazy(loadResearchObservatoryPage);
const CommandPalette = React.lazy(loadCommandPalette);

const INTRO_SESSION_KEY = 'tarun_torii_kyoto_theme_v11';
const SAKURA_STORAGE_KEY = 'tarun_sakura_mode_v2';
const THEME_STORAGE_KEY = 'tarun_theme_mode_v1';

function readInitialTheme(): { mode: ThemeMode; manual: boolean } {
  if (typeof window === 'undefined') {
    return { mode: 'light', manual: false };
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return { mode: saved, manual: true };
    }
  } catch {
    // Ignore storage access errors
  }
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return { mode: prefersDark ? 'dark' : 'light', manual: false };
}

export const App: React.FC = () => {
  const [profile, setProfile] = useState<ProfileReport>(bundledProfile as ProfileReport);
  const [themeState, setThemeState] = useState<{ mode: ThemeMode; manual: boolean }>(() =>
    readInitialTheme()
  );
  const theme = themeState.mode;
  const isDark = theme === 'dark';

  const [fxOn, setFxOn] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const motionOn = true;
  const [sakuraMode, setSakuraMode] = useState<SakuraMode>(() => {
    if (typeof window === 'undefined') return 'all-pages';
    try {
      const saved = window.localStorage.getItem(SAKURA_STORAGE_KEY);
      if (saved === 'hero-footer' || saved === 'all-pages' || saved === 'off') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'all-pages';
  });
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [introRevealing, setIntroRevealing] = useState<boolean>(false);
  const [entranceKey, setEntranceKey] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1' ? 1 : 0;
    } catch {
      return 0;
    }
  });

  // Dedicated sub-pages: Project Case Study, Research Observatory, OR About Sensei & Journey Page
  const [selectedProject, setSelectedProject] = useState<FeaturedProject | null>(() => {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash;
    if (hash.startsWith('#project/')) {
      const slug = hash.slice('#project/'.length);
      return (bundledProfile as ProfileReport).featuredProjects.find((p) => p.id === slug) ?? null;
    }
    return null;
  });
  const [selectedResearch, setSelectedResearch] = useState<ResearchInterest | null>(() => {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash;
    if (hash.startsWith('#research/')) {
      const slug = hash.slice('#research/'.length);
      return (bundledProfile as ProfileReport).researchInterests.find((r) => r.id === slug) ?? null;
    }
    return null;
  });
  const [aboutPageOpen, setAboutPageOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#about-sensei';
  });

  const [activeNav, setActiveNav] = useState<string>('home');
  const [showTopBtn, setShowTopBtn] = useState<boolean>(false);

  const [botOpen, setBotOpen] = useState<boolean>(false);
  const [externalBotPrompt, setExternalBotPrompt] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);

  // Bind persistent low-volume ambient audio loop once at root (never stops/restarts on scroll)
  useEffect(() => {
    japaneseAmbientAudio.bindAutoUnlock();
    if (!japaneseAmbientAudio.getState().muted) {
      void japaneseAmbientAudio.start();
    }
  }, []);

  // Global Ctrl+K / Cmd+K shortcut to toggle Quick Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync dark mode class + color-scheme cleanly
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
  }, [isDark]);

  // Live OS/System preference sync whenever user hasn't manually overridden the theme
  useEffect(() => {
    if (themeState.manual || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = (e: MediaQueryListEvent) => {
      setThemeState({ mode: e.matches ? 'dark' : 'light', manual: false });
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onSystemChange);
      return () => mql.removeEventListener('change', onSystemChange);
    }
    return undefined;
  }, [themeState.manual]);

  const handleToggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev.mode === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return { mode: next, manual: true };
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('motion-on', motionOn);
    document.documentElement.classList.toggle('fx-off', !fxOn);
  }, [motionOn, fxOn]);

  useEffect(() => {
    return initPerformanceTier();
  }, []);

  // Quietly prefetch split chunks & decode project WebP imagery once main UI settles
  useEffect(() => {
    const cancelChunks = prefetchChunksOnIdle([
      ['sensei-studio', loadSenseiStudio],
      ['case-study', loadProjectCaseStudy],
      ['command-palette', loadCommandPalette],
      ['research-observatory', loadResearchObservatoryPage],
      ['about-sensei', loadAboutSenseiPage],
    ]);
    const cancelImages = predecodeImageList(
      Object.values(PROJECT_VISUALS).map((item) => item.src)
    );
    return () => {
      cancelChunks();
      cancelImages();
    };
  }, []);

  const handleChangeSakuraMode = useCallback((next: SakuraMode) => {
    setSakuraMode(next);
    try {
      window.localStorage.setItem(SAKURA_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleRevealPortfolio = useCallback(() => {
    setIntroRevealing(true);
    setEntranceKey((k) => k + 1);
    japaneseAmbientAudio.ensureDefaultOnPortfolioEnter(0.18);
  }, []);

  const handleCompleteIntro = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setShowIntro(false);
    setIntroRevealing(false);
    japaneseAmbientAudio.ensureDefaultOnPortfolioEnter(0.18);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setBotOpen(false);
    setIntroRevealing(false);
    setShowIntro(true);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/profile')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProfileReport | null) => {
        if (
          active &&
          data &&
          data.meta &&
          Array.isArray(data.featuredProjects) &&
          Array.isArray(data.researchInterests)
        ) {
          setProfile(data);
        }
      })
      .catch(() => {
        // Keep bundled verified report silently (also powers offline PWA mode)
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const hash = window.location.hash;
      triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
      if (hash.startsWith('#project/')) {
        const slug = hash.slice('#project/'.length);
        const found = profile.featuredProjects.find((p) => p.id === slug) ?? null;
        setAboutPageOpen(false);
        setSelectedResearch(null);
        setSelectedProject(found);
      } else if (hash.startsWith('#research/')) {
        const slug = hash.slice('#research/'.length);
        const found = profile.researchInterests.find((r) => r.id === slug) ?? null;
        setAboutPageOpen(false);
        setSelectedProject(null);
        setSelectedResearch(found);
      } else if (hash === '#about-sensei') {
        setSelectedProject(null);
        setSelectedResearch(null);
        setAboutPageOpen(true);
      } else {
        setSelectedProject(null);
        setSelectedResearch(null);
        setAboutPageOpen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [profile.featuredProjects, profile.researchInterests]);

  useEffect(() => {
    let rafPending = false;
    const syncScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        if (aboutPageOpen) {
          setActiveNav('about-sensei');
        } else if (selectedProject) {
          setActiveNav('projects');
        } else if (selectedResearch) {
          setActiveNav('research');
        } else {
          const sections = ['contact', 'research', 'experience', 'projects', 'skills', 'home'];
          for (const id of sections) {
            const el = document.getElementById(id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (rect.top <= 160) {
              setActiveNav(id);
              break;
            }
          }
        }
        setShowTopBtn(window.scrollY > window.innerHeight * 0.85);
      });
    };

    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, [selectedProject, selectedResearch, aboutPageOpen]);

  const handleNavigate = useCallback(
    (target: string) => {
      const behavior: ScrollBehavior = motionOn ? 'smooth' : 'auto';
      if (selectedProject || selectedResearch || aboutPageOpen) {
        setSelectedProject(null);
        setSelectedResearch(null);
        setAboutPageOpen(false);
        if (
          window.location.hash.startsWith('#project/') ||
          window.location.hash.startsWith('#research/') ||
          window.location.hash === '#about-sensei'
        ) {
          window.history.replaceState(null, '', target === 'home' ? '#' : `#${target}`);
        }
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            if (target === 'home') {
              window.scrollTo({ top: 0, behavior });
            } else {
              document.getElementById(target)?.scrollIntoView({ behavior });
            }
          });
        });
        return;
      }

      if (target === 'home') {
        window.scrollTo({ top: 0, behavior });
      } else {
        document.getElementById(target)?.scrollIntoView({ behavior });
      }
    },
    [selectedProject, selectedResearch, aboutPageOpen, motionOn]
  );

  const handleOpenAboutPage = useCallback(() => {
    setSelectedProject(null);
    setSelectedResearch(null);
    setAboutPageOpen(true);
    window.history.pushState({ view: 'about-sensei' }, '', '#about-sensei');
    window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'auto' });
  }, [motionOn]);

  const handleBackFromAboutPage = useCallback(() => {
    const behavior: ScrollBehavior = motionOn ? 'smooth' : 'auto';
    setAboutPageOpen(false);
    if (window.location.hash === '#about-sensei') {
      window.history.replaceState(null, '', '#home');
    }
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior });
    });
  }, [motionOn]);

  const handleSelectProject = useCallback(
    (project: FeaturedProject) => {
      setAboutPageOpen(false);
      setSelectedResearch(null);
      setSelectedProject(project);
      window.history.pushState({ projectId: project.id }, '', `#project/${project.id}`);
      window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'auto' });
    },
    [motionOn]
  );

  const handleBackFromCaseStudy = useCallback(() => {
    const behavior: ScrollBehavior = motionOn ? 'smooth' : 'auto';
    setSelectedProject(null);
    if (window.location.hash.startsWith('#project/')) {
      window.history.replaceState(null, '', '#projects');
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById('projects')?.scrollIntoView({ behavior });
      });
    });
  }, [motionOn]);

  const handleSelectResearch = useCallback(
    (topic: ResearchInterest) => {
      setAboutPageOpen(false);
      setSelectedProject(null);
      setSelectedResearch(topic);
      window.history.pushState({ researchId: topic.id }, '', `#research/${topic.id}`);
      window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'auto' });
    },
    [motionOn]
  );

  const handleBackFromResearch = useCallback(() => {
    const behavior: ScrollBehavior = motionOn ? 'smooth' : 'auto';
    setSelectedResearch(null);
    if (window.location.hash.startsWith('#research/')) {
      window.history.replaceState(null, '', '#research');
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById('research')?.scrollIntoView({ behavior });
      });
    });
  }, [motionOn]);

  const handleAskBotAboutProject = useCallback((project: FeaturedProject) => {
    setExternalBotPrompt(
      `Tell me about Tarun's ${project.title} project—how was it built and what were the key highlights?`
    );
    setBotOpen(true);
  }, []);

  const handleAskBotAboutExperience = useCallback((item: ExperienceItem) => {
    setExternalBotPrompt(
      `Tell me about Tarun's ${item.title} at ${item.org} (${item.period}) and what he accomplished there.`
    );
    setBotOpen(true);
  }, []);

  const handleAskBotAboutResearch = useCallback((_topicTitle: string, prompt: string) => {
    setExternalBotPrompt(prompt);
    setBotOpen(true);
  }, []);

  const handleAskBotPrompt = useCallback((prompt?: string) => {
    if (prompt && prompt.trim()) {
      setExternalBotPrompt(prompt.trim());
    }
    setBotOpen(true);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-[200] focus:rounded-lg focus:bg-[var(--btn-primary-bg)] focus:px-4 focus:py-2 focus:text-[var(--btn-primary-fg)]"
      >
        Skip to content
      </a>

      {/* Iconic Front-of-Gate Kyoto Torii Intro with Wooden Signboard & Seamless Zero-Cut Crossfade */}
      {showIntro && (
        <ToriiGateIntro3D
          motionOn={motionOn}
          isDark={isDark}
          onRevealPortfolio={handleRevealPortfolio}
          onComplete={handleCompleteIntro}
        />
      )}

      {/* Pixel Spark Cursor + Neuron Waves + Evenly Spread Pixel Sakura & Snow on Main Site */}
      <PixelOverlays
        motionOn={fxOn && !(showIntro && !introRevealing)}
        sakuraMode={(showIntro && !introRevealing) || selectedResearch ? 'off' : sakuraMode}
        isDark={isDark}
      />

      <Header
        displayName={profile.meta.displayName}
        resumeUrl={profile.meta.resumeUrl}
        resumeFilename={profile.meta.resumeFilename}
        activeNav={activeNav}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        motionOn={motionOn}
        fxOn={fxOn}
        sakuraMode={sakuraMode}
        onChangeSakuraMode={handleChangeSakuraMode}
        onToggleMotion={() => setFxOn((f) => !f)}
        onOpenAboutPage={handleOpenAboutPage}
        onReplayIntro={handleReplayIntro}
        onOpenCommandPalette={() => {
          runOncePrefetch('command-palette', loadCommandPalette);
          setPaletteOpen(true);
        }}
        onNavigate={handleNavigate}
      />

      <main id="main-content" tabIndex={-1}>
        {aboutPageOpen ? (
          <Suspense fallback={<div className="min-h-screen bg-[var(--canvas)]" aria-busy="true" />}>
            <AboutSenseiPage
              profile={profile}
              isDark={isDark}
              motionOn={motionOn}
              fxOn={fxOn}
              sakuraMode={sakuraMode}
              onChangeSakuraMode={handleChangeSakuraMode}
              onBack={handleBackFromAboutPage}
              onReplayIntro={handleReplayIntro}
              onOpenBot={() => setBotOpen(true)}
            />
          </Suspense>
        ) : selectedProject ? (
          <Suspense fallback={<div className="min-h-screen bg-[var(--canvas)]" aria-busy="true" />}>
            <ProjectCaseStudy
              project={selectedProject}
              allProjects={profile.featuredProjects}
              botName={profile.bot.name}
              sakuraMode={sakuraMode}
              isDark={isDark}
              onChangeSakuraMode={handleChangeSakuraMode}
              onBack={handleBackFromCaseStudy}
              onSelectProject={handleSelectProject}
              onAskBotAboutProject={handleAskBotAboutProject}
              onAskBotPrompt={handleAskBotPrompt}
            />
          </Suspense>
        ) : selectedResearch ? (
          <Suspense fallback={<div className="min-h-screen bg-[var(--canvas)]" aria-busy="true" />}>
            <ResearchObservatoryPage
              topic={selectedResearch}
              allTopics={profile.researchInterests}
              botName={profile.bot.name}
              onBack={handleBackFromResearch}
              onSelectTopic={handleSelectResearch}
              onAskBotAboutResearch={handleAskBotAboutResearch}
            />
          </Suspense>
        ) : (
          <div>
            <HeroAndAbout
              profile={profile}
              motionOn={motionOn}
              fxOn={fxOn}
              isDark={isDark}
              entranceKey={entranceKey}
              sakuraMode={sakuraMode}
            />
            <DynamicMetricStrip
              stats={profile.stats}
              motionOn={motionOn}
              isDark={isDark}
            />
            <ScrollReveal motionOn={motionOn} variant="calm-stage" stickySafe>
              <TieredSkillsSection skillTiers={profile.skillTiers} />
            </ScrollReveal>
            <ProjectsSection
              featuredProjects={profile.featuredProjects}
              archiveGroups={profile.archiveGroups}
              githubUrl={profile.meta.github}
              motionOn={motionOn}
              onSelectProject={handleSelectProject}
            />
            <ScrollReveal motionOn={motionOn} variant="timeline-stage">
              <ExperienceSection
                experience={profile.experience}
                certifications={profile.certifications}
                meta={profile.meta}
                botName={profile.bot.name}
                motionOn={motionOn}
                fxOn={fxOn}
                isDark={isDark}
                onAskBotAboutExperience={handleAskBotAboutExperience}
              />
            </ScrollReveal>
            <ScrollReveal motionOn={motionOn} variant="observatory-veil">
              <ResearchInterestsSection
                intro={profile.researchIntro}
                interests={profile.researchInterests}
                botName={profile.bot.name}
                motionOn={motionOn}
                fxOn={fxOn}
                isDark={isDark}
                onAskBotAboutResearch={handleAskBotAboutResearch}
                onSelectResearch={handleSelectResearch}
              />
            </ScrollReveal>
            <ScrollReveal motionOn={motionOn} variant="letterpress-rise">
              <ResumeContact
                meta={profile.meta}
                motionOn={motionOn}
                fxOn={fxOn}
                isDark={isDark}
              />
            </ScrollReveal>
          </div>
        )}
      </main>

      <ScrollReveal motionOn={motionOn} variant="footer-wave">
        <Footer
          meta={profile.meta}
          motionOn={motionOn}
          fxOn={fxOn}
          isDark={isDark}
          sakuraMode={sakuraMode}
          onChangeSakuraMode={handleChangeSakuraMode}
          onOpenRecruiterBrief={handleOpenAboutPage}
          onReplayIntro={handleReplayIntro}
          onNavigate={handleNavigate}
          onOpenBot={() => setBotOpen(true)}
        />
      </ScrollReveal>

      {showTopBtn && (
        <button
          type="button"
          onClick={(e) => {
            triggerNeuronWaveFromEvent(e, 'page', '#FF8AD2');
            window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'auto' });
          }}
          aria-label="Scroll back to top"
          className="btn-top-sakura fixed right-4 bottom-20 z-[68] lg:right-6 lg:bottom-6"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
          <span>Top</span>
        </button>
      )}

      <OfflineIndicator />

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            profile={profile}
            isDark={isDark}
            onSelectProject={handleSelectProject}
            onNavigate={handleNavigate}
            onOpenAboutPage={handleOpenAboutPage}
            onToggleTheme={handleToggleTheme}
            onReplayIntro={handleReplayIntro}
            onAskBot={handleAskBotPrompt}
          />
        </Suspense>
      )}

      <SenseiBot
        config={profile.bot}
        motionOn={motionOn}
        isDark={isDark}
        isOpen={botOpen}
        onSetOpen={setBotOpen}
        externalPrompt={externalBotPrompt}
        onConsumeExternalPrompt={() => setExternalBotPrompt(null)}
      />
    </div>
  );
};

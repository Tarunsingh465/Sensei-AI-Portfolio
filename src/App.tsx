import React, { useCallback, useEffect, useState } from 'react';
import bundledProfile from '../profile_report.json';
import { ToriiGateIntro3D } from './components/ToriiGateIntro3D';
import { ExperienceSection } from './components/ExperienceSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroAndAbout } from './components/HeroAndAbout';
import { PixelOverlays, type SakuraMode } from './components/PixelOverlays';
import { ProjectCaseStudy } from './components/ProjectCaseStudy';
import { ProjectsSection } from './components/ProjectsSection';
import { RecruiterBriefModal } from './components/RecruiterBriefModal';
import { ResearchInterestsSection } from './components/ResearchInterestsSection';
import { ResumeContact } from './components/ResumeContact';
import { SenseiBot } from './components/SenseiBot';
import { TieredSkillsSection } from './components/TieredSkillsSection';
import type { ExperienceItem, FeaturedProject, ProfileReport } from './types/profile';
import { triggerNeuronWave, triggerNeuronWaveFromEvent } from './utils/neuronWave';

const INTRO_SESSION_KEY = 'tarun_torii_anime_intro_seen_v3';
const SAKURA_STORAGE_KEY = 'tarun_sakura_mode_v1';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<ProfileReport>(bundledProfile as ProfileReport);
  const [motionOn, setMotionOn] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [sakuraMode, setSakuraMode] = useState<SakuraMode>(() => {
    if (typeof window === 'undefined') return 'hero-footer';
    try {
      const saved = window.localStorage.getItem(SAKURA_STORAGE_KEY);
      if (saved === 'hero-footer' || saved === 'all-pages' || saved === 'off') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'hero-footer';
  });
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [recruiterBriefOpen, setRecruiterBriefOpen] = useState<boolean>(false);

  const [activeNav, setActiveNav] = useState<string>('home');
  const [showTopBtn, setShowTopBtn] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<FeaturedProject | null>(null);

  const [botOpen, setBotOpen] = useState<boolean>(false);
  const [externalBotPrompt, setExternalBotPrompt] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('motion-on', motionOn);
  }, [motionOn]);

  const handleChangeSakuraMode = useCallback((next: SakuraMode) => {
    setSakuraMode(next);
    try {
      window.localStorage.setItem(SAKURA_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleCompleteIntro = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setRecruiterBriefOpen(false);
    setBotOpen(false);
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
        // Keep bundled verified report silently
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
        setSelectedProject(found);
      } else {
        setSelectedProject(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [profile.featuredProjects]);

  useEffect(() => {
    const syncScroll = () => {
      if (!selectedProject) {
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
      } else {
        setActiveNav('projects');
      }
      setShowTopBtn(window.scrollY > window.innerHeight * 0.85);
    };

    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, [selectedProject]);

  const handleNavigate = useCallback(
    (target: string) => {
      if (selectedProject) {
        setSelectedProject(null);
        if (window.location.hash.startsWith('#project/')) {
          window.history.replaceState(null, '', target === 'home' ? '#' : `#${target}`);
        }
        window.setTimeout(() => {
          if (target === 'home') {
            window.scrollTo({ top: 0, behavior: 'auto' });
          } else {
            document.getElementById(target)?.scrollIntoView({ behavior: 'auto' });
          }
        }, 20);
        return;
      }

      if (target === 'home') {
        window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'auto' });
      } else {
        document
          .getElementById(target)
          ?.scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto' });
      }
    },
    [selectedProject, motionOn]
  );

  const handleSelectProject = useCallback((project: FeaturedProject) => {
    setSelectedProject(project);
    window.history.pushState({ projectId: project.id }, '', `#project/${project.id}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBackFromCaseStudy = useCallback(() => {
    setSelectedProject(null);
    if (window.location.hash.startsWith('#project/')) {
      window.history.replaceState(null, '', '#projects');
    }
    window.setTimeout(() => {
      document.getElementById('projects')?.scrollIntoView({ behavior: 'auto' });
    }, 20);
  }, []);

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

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-[200] focus:rounded-lg focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-[var(--sakura)]"
      >
        Skip to content
      </a>

      {/* Once-per-session 3D Golden-Hour Japanese Sakura Torii Gate Uphill Approach */}
      {showIntro && (
        <ToriiGateIntro3D motionOn={motionOn} onComplete={handleCompleteIntro} />
      )}

      {/* Box-Free AI Pixel Spark Cursor + Trails + AI Neuron Waves + Optional All-Pages Sakura */}
      <PixelOverlays motionOn={motionOn} sakuraMode={sakuraMode} />

      <Header
        displayName={profile.meta.displayName}
        resumeUrl={profile.meta.resumeUrl}
        resumeFilename={profile.meta.resumeFilename}
        activeNav={activeNav}
        motionOn={motionOn}
        sakuraMode={sakuraMode}
        onChangeSakuraMode={handleChangeSakuraMode}
        onToggleMotion={() => setMotionOn((m) => !m)}
        onOpenRecruiterBrief={() => setRecruiterBriefOpen(true)}
        onReplayIntro={handleReplayIntro}
        onNavigate={handleNavigate}
      />

      <main id="main-content" tabIndex={-1}>
        {selectedProject ? (
          <ProjectCaseStudy
            project={selectedProject}
            allProjects={profile.featuredProjects}
            botName={profile.bot.name}
            sakuraMode={sakuraMode}
            onChangeSakuraMode={handleChangeSakuraMode}
            onBack={handleBackFromCaseStudy}
            onSelectProject={handleSelectProject}
            onAskBotAboutProject={handleAskBotAboutProject}
          />
        ) : (
          <>
            <HeroAndAbout
              profile={profile}
              motionOn={motionOn}
              sakuraMode={sakuraMode}
              onChangeSakuraMode={handleChangeSakuraMode}
              onToggleMotion={() => setMotionOn((m) => !m)}
              onOpenRecruiterBrief={() => setRecruiterBriefOpen(true)}
              onReplayIntro={handleReplayIntro}
              onExploreProjects={() => handleNavigate('projects')}
              onOpenBot={() => setBotOpen(true)}
            />
            <TieredSkillsSection skillTiers={profile.skillTiers} />
            <ProjectsSection
              featuredProjects={profile.featuredProjects}
              archiveGroups={profile.archiveGroups}
              githubUrl={profile.meta.github}
              onSelectProject={handleSelectProject}
            />
            <ExperienceSection
              experience={profile.experience}
              certifications={profile.certifications}
              meta={profile.meta}
              botName={profile.bot.name}
              onAskBotAboutExperience={handleAskBotAboutExperience}
            />
            <ResearchInterestsSection
              intro={profile.researchIntro}
              interests={profile.researchInterests}
            />
            <ResumeContact meta={profile.meta} />
          </>
        )}
      </main>

      <Footer
        meta={profile.meta}
        motionOn={motionOn}
        sakuraMode={sakuraMode}
        onChangeSakuraMode={handleChangeSakuraMode}
        onOpenRecruiterBrief={() => setRecruiterBriefOpen(true)}
        onReplayIntro={handleReplayIntro}
        onNavigate={handleNavigate}
        onOpenBot={() => setBotOpen(true)}
      />

      {showTopBtn && (
        <button
          type="button"
          onClick={(e) => {
            triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
            window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'auto' });
          }}
          className="fixed bottom-5 left-5 z-40 rounded-xl border-2 border-[var(--ink)] bg-[var(--sakura)] px-3.5 py-2 text-sm font-extrabold text-[var(--ink)] shadow-[3px_3px_0_#0A0A0A] transition-colors hover:bg-[var(--ink)] hover:text-[var(--sakura)]"
        >
          ↑ Top
        </button>
      )}

      <RecruiterBriefModal
        profile={profile}
        isOpen={recruiterBriefOpen}
        onClose={() => setRecruiterBriefOpen(false)}
        onOpenFlagship={handleSelectProject}
        onOpenBot={() => setBotOpen(true)}
      />

      <SenseiBot
        config={profile.bot}
        motionOn={motionOn}
        isOpen={botOpen}
        onSetOpen={setBotOpen}
        externalPrompt={externalBotPrompt}
        onConsumeExternalPrompt={() => setExternalBotPrompt(null)}
      />
    </div>
  );
};

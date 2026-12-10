export type TrackId = 'ml' | 'llm' | 'vision' | 'data';

export interface ProfileMeta {
  brand: string;
  displayName: string;
  shortName: string;
  botProjectName: string;
  role: string;
  degree: string;
  institution: string;
  cgpa: string;
  graduationYear: string;
  location: string;
  email: string;
  github: string;
  linkedin: string;
  resumeUrl: string;
  resumeFilename: string;
  publishedPapersCount: number;
  heroCaption: string;
  heroSubLines: string[];
}

export interface ProfileStat {
  value: string;
  label: string;
}

export interface SkillSubgroup {
  heading: string;
  studyOnly?: boolean;
  items: string[];
}

export interface SkillCategory {
  id: string;
  number: string;
  badge: 'Primary' | 'Foundation' | 'Supporting';
  title: string;
  trackColor: string;
  summary: string;
  studyDisclaimer?: string;
  groups: SkillSubgroup[];
}

export interface SkillTier {
  id: 'primary' | 'foundation' | 'supporting';
  tierLabel: string;
  tierDescription: string;
  categories: SkillCategory[];
}

export interface FeaturedProject {
  id: string;
  number: string;
  title: string;
  category: string;
  track: TrackId;
  status: string;
  summary: string;
  highlights: string[];
  metrics: string[];
  stack: string[];
  githubUrl: string;
  hasLiveDemoNote?: string;
}

export interface ArchiveProject {
  number: string;
  title: string;
  summary: string;
  bullets: string[];
  stack: string[];
  githubUrl?: string;
}

export interface ArchiveGroup {
  id: 'ml' | 'nlp' | 'data' | 'backend';
  label: string;
  projects: ArchiveProject[];
}

export interface ExperienceItem {
  id: string;
  period: string;
  category: 'experience' | 'education';
  title: string;
  org: string;
  location: string;
  bullets: string[];
  highlights: string[];
}

export interface CertificationItem {
  id: string;
  kind: string;
  title: string;
  org: string;
  detail: string;
}

export interface ResearchInterest {
  id: string;
  number: string;
  title: string;
  trackColor: string;
  summary: string;
  focusAreas: string[];
  explorationNote: string;
}

export interface BotConfig {
  name: string;
  greeting: string;
  idleThoughts: string[];
  starterPrompts: string[];
}

export interface ProfileReport {
  meta: ProfileMeta;
  about: {
    headline: string;
    paragraphs: string[];
  };
  stats: ProfileStat[];
  skillTiers: SkillTier[];
  featuredProjects: FeaturedProject[];
  archiveGroups: ArchiveGroup[];
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  researchIntro: string;
  researchInterests: ResearchInterest[];
  bot: BotConfig;
}

export type WorkStatus = 'completed' | 'active';
export type ExperienceProgramType = 'internship' | 'training';
export type ProjectStatus = 'completed' | 'in-development';
export type JourneyCategory =
  | 'education'
  | 'project'
  | 'internship'
  | 'training'
  | 'leadership'
  | 'achievement';
export type JourneyStatus = 'completed' | 'ongoing' | 'active' | 'in-development';

export interface ProfileIdentity {
  name: string;
  title: string;
  supportingStatement: string;
  brand: string;
  location: string;
  availability: string;
  tagline: string;
  avatarPath: string;
  avatarOptimizedPath?: string;
  publicResumePath?: string;
}

export interface EducationInfo {
  institution: string;
  shortName: string;
  degree: string;
  startYear: number;
  graduationYear: number;
  cgpa: number;
  cgpaScale: number;
}

export interface AboutPillar {
  id: string;
  title: string;
  eyebrow: string;
  summary: string;
}

export interface AboutInfo {
  editorialIntro: string;
  pillars: AboutPillar[];
}

export interface ExperienceEntry {
  company: string;
  role: string;
  programType: ExperienceProgramType;
  start: string;
  end: string;
  status: WorkStatus;
  logoPath?: string;
  summary: string;
  highlights: string[];
  technologies: string[];
}

export interface LeadershipEntry {
  role: string;
  organization: string;
  start: string;
  end: string | null;
  status: WorkStatus;
  logoPath?: string;
}

export interface ProjectEntry {
  name: string;
  fullTitle?: string;
  status: ProjectStatus;
  featured: boolean;
  period?: string;
  description: string;
  highlights: string[];
  ownerReportedCapabilities?: string[];
  inDevelopmentCapabilities?: string[];
  plannedCapabilities?: string[];
  hardestDecision?: string;
  technologies: string[];
  liveUrl?: string;
  repoUrl?: string;
  imagePath?: string;
  optimizedImagePath?: string;
}

export interface JourneyMilestone {
  id: string;
  title: string;
  dateLabel: string;
  organization: string;
  category: JourneyCategory;
  status: JourneyStatus;
  summary: string;
  highlights: string[];
  tags?: string[];
}

export type SkillsTaxonomy = Record<string, string[]>;

export interface ContactInfo {
  email: string;
  github: string;
  linkedin: string;
  portfolio: string;
}

export interface ProfileData {
  profile: ProfileIdentity;
  education: EducationInfo;
  about: AboutInfo;
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  skills: SkillsTaxonomy;
  leadership: LeadershipEntry[];
  journey: JourneyMilestone[];
  contact: ContactInfo;
  achievements: string[];
}

export type WorkStatus = 'completed' | 'active';
export type ExperienceProgramType = 'internship' | 'training';
export type ProjectStatus = 'completed' | 'in-development';
export type ProjectCategory =
  | 'ai-ml'
  | 'full-stack'
  | 'mobile'
  | 'data-engineering'
  | 'other-engineering';
export type DemoStatus =
  | 'live'
  | 'degraded'
  | 'auth-gated'
  | 'unconfirmed'
  | 'unavailable';
export type RepoAccess = 'public' | 'suppressed' | 'private' | 'unavailable';
export type ArchitectureLayerStatus =
  | 'implemented'
  | 'in-development'
  | 'planned';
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

export type WorkMode = 'Remote' | 'On-site' | 'Hybrid';
export type SkillClassification = 'verified' | 'foundational';
export type SkillItemKind = 'technology' | 'capability';
export type SkillEvidenceLevel =
  | 'completed-project'
  | 'in-development-prototype'
  | 'internship'
  | 'coursework-foundational';

export interface ExperienceEntry {
  id: string;
  company: string;
  organizationFull?: string;
  role: string;
  programType: ExperienceProgramType;
  mode?: WorkMode;
  durationLabel?: string;
  trackGroupId?: string;
  start: string;
  end: string;
  status: WorkStatus;
  logoPath?: string;
  logoOptimizedPath?: string;
  verifiedCourseCount?: number;
  capstoneTitle?: string;
  summary: string;
  highlights: string[];
  capabilities?: string[];
  technologies: string[];
  documentStatusNote?: string;
}

export interface ExperienceProgramMetric {
  value: string;
  label: string;
  detail: string;
}

export interface ExperienceTrackAttribution {
  experienceId: string;
  label: string;
  value: string;
}

export interface ExperienceProgramGroup {
  id: string;
  organization: string;
  title: string;
  periodStart: string;
  periodEnd: string;
  memberExperienceIds: string[];
  sharedMetrics: ExperienceProgramMetric[];
  trackAttributions: ExperienceTrackAttribution[];
}

export interface LeadershipEntry {
  role: string;
  organization: string;
  start: string;
  end: string | null;
  status: WorkStatus;
  logoPath?: string;
}

export interface ArchitectureLayer {
  id: string;
  label: string;
  detail: string;
  status: ArchitectureLayerStatus;
}

export interface ArchitectureFlow {
  from: string;
  to: string;
  label: string;
}

export interface ProjectArchitecture {
  summary: string;
  layers: ArchitectureLayer[];
  flows: ArchitectureFlow[];
}

export interface ProjectMetric {
  value: string;
  label: string;
  context: string;
}

export interface ProjectCaseStudy {
  overview: string;
  problemStatement: string;
  solution: string;
  architecture: ProjectArchitecture;
  engineeringChallenges: string[];
  technicalDecisions: string[];
  metrics?: ProjectMetric[];
  futureImprovements: string[];
}

export interface ProjectEntry {
  name: string;
  slug: string;
  fullTitle?: string;
  subtitle?: string;
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  period?: string;
  periodLabel?: string;
  demoStatus: DemoStatus;
  demoStatusNote?: string;
  repoAccess?: RepoAccess;
  description: string;
  highlights: string[];
  prototypeCapabilities?: string[];
  ownerReportedCapabilities?: string[];
  inDevelopmentCapabilities?: string[];
  plannedCapabilities?: string[];
  hardestDecision?: string;
  caseStudy?: ProjectCaseStudy;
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

export interface SkillCatalogItem {
  id: string;
  name: string;
  classification: SkillClassification;
  kind: SkillItemKind;
  evidenceTypes: SkillEvidenceLevel[];
  projectSlugs: string[];
  labReference?: boolean;
  experienceIds: string[];
  aliases: string[];
  evidenceNote?: string;
}

export interface SkillCategoryCatalog {
  id: string;
  title: string;
  capabilitySummary: string;
  items: SkillCatalogItem[];
}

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
  experiencePrograms?: ExperienceProgramGroup[];
  projects: ProjectEntry[];
  skills: SkillsTaxonomy;
  skillCatalog?: SkillCategoryCatalog[];
  leadership: LeadershipEntry[];
  journey: JourneyMilestone[];
  contact: ContactInfo;
  achievements: string[];
}

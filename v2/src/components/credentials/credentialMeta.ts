import type {
  CredentialCategory,
  CredentialEvidenceStatus,
  CredentialType,
} from '../../types/profile';

type BadgeTone = 'primary' | 'secondary' | 'success' | 'neutral';

const TYPE_META: Record<CredentialType, { label: string; tone: BadgeTone }> = {
  'competition-award': { label: 'Competition Award', tone: 'primary' },
  'competition-participation': { label: 'Participation', tone: 'neutral' },
  'course-completion': { label: 'Course Completion', tone: 'secondary' },
  'internship-completion': { label: 'Internship Completion', tone: 'success' },
  'structured-training-completion': { label: 'Structured AI Training', tone: 'secondary' },
  'leadership-recognition': { label: 'Leadership Recognition', tone: 'primary' },
  'volunteer-recognition': { label: 'Volunteer & Service', tone: 'success' },
  'workshop-completion': { label: 'Practical Workshop', tone: 'neutral' },
  'bootcamp-completion': { label: 'Bootcamp Completion', tone: 'neutral' },
  'event-participation': { label: 'Exhibition Participation', tone: 'neutral' },
};

const CATEGORY_LABELS: Record<CredentialCategory, string> = {
  'ai-cloud': 'AI Engineering & Cloud Credentials',
  competitions: 'Competitions & Exhibitions',
  'leadership-service': 'Leadership & Community Service',
  'engineering-bootcamps': 'Engineering Bootcamps & Workshops',
  'professional-experience': 'Professional Experience & Training',
};

const EVIDENCE_LABELS: Record<CredentialEvidenceStatus, string> = {
  'document-inspected': 'Certificate reviewed',
  'owner-reported': 'Self-reported record',
};

export function getCredentialTypeLabel(type: CredentialType): string {
  return TYPE_META[type].label;
}

export function getCredentialTypeTone(type: CredentialType): BadgeTone {
  return TYPE_META[type].tone;
}

export function getCredentialCategoryLabel(category: CredentialCategory): string {
  return CATEGORY_LABELS[category];
}

export function getEvidenceStatusLabel(status: CredentialEvidenceStatus): string {
  return EVIDENCE_LABELS[status];
}

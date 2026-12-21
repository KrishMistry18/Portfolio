import {
  getExperiencePrograms,
  getExperienceSummaryStats,
  getSortedExperience,
  profileData,
} from '../data/profile';
import { formatDateRange } from '../utils/format';
import { ExperienceCard } from '../components/experience/ExperienceCard';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';

interface ExperienceSectionProps {
  onOpenCredential?: (credentialId: string, triggerEl: HTMLElement) => void;
}

export function ExperienceSection({ onOpenCredential }: ExperienceSectionProps) {
  const entries = getSortedExperience(profileData);
  const stats = getExperienceSummaryStats(profileData);
  const programs = getExperiencePrograms(profileData);

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="experience-heading"
          eyebrow="/ EXPERIENCE & TRAINING"
          title="Engineering Internships & Applied AI Programs"
          subtitle="Remote engineering internships alongside structured AI training, ordered chronologically with expandable technical context."
        />

        <div
          className="v2-exp-summary-strip"
          role="region"
          aria-label="Experience and training summary counts"
        >
          <div className="v2-exp-summary-pill">
            <strong>{stats.completedInternships}</strong> Completed Internships
          </div>
          <div className="v2-exp-summary-pill">
            <strong>{stats.completedTrainings}</strong> Completed AI Training Program
          </div>
          <div className="v2-exp-summary-pill">
            <strong>{stats.remoteCount}</strong> Remote Experiences
          </div>
        </div>

        <div className="v2-exp-grid">
          {entries.map((item) => (
            <ExperienceCard
              key={item.id}
              item={item}
              onOpenCredential={onOpenCredential}
            />
          ))}
        </div>

        {programs.map((program) => (
          <Card
            key={program.id}
            elevated
            className="v2-flyrank-shared-card"
            data-testid={`program-summary-${program.id}`}
          >
            <div className="v2-card-top">
              <div>
                <p className="v2-eyebrow" style={{ marginBottom: '0.25rem' }}>
                  SHARED PROGRAM RECORD · {formatDateRange(program.periodStart, program.periodEnd)}
                </p>
                <h3 className="v2-card-title">{program.title}</h3>
              </div>
              <Badge tone="secondary">Combined ML + AI Fluency</Badge>
            </div>

            <p className="v2-muted">
              Consolidated outcomes documented across both FlyRank AI tracks (July 1 – September 13, 2026), reported once here to avoid double-counting shared program figures across individual cards.
            </p>

            <div className="v2-flyrank-metrics-grid">
              {program.sharedMetrics.map((metric) => (
                <div key={metric.label} className="v2-flyrank-metric-box">
                  <div className="v2-flyrank-metric-value">{metric.value}</div>
                  <div className="v2-flyrank-metric-label">{metric.label}</div>
                  <p className="v2-flyrank-metric-detail">{metric.detail}</p>
                </div>
              ))}
            </div>

            <div className="v2-flyrank-attributions">
              {program.trackAttributions.map((attr) => (
                <div key={attr.experienceId} className="v2-flyrank-attr-item">
                  <span className="v2-meta-label">{attr.label}:</span>{' '}
                  <span>{attr.value}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

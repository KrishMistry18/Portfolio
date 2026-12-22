import {
  getExperiencePrograms,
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
          eyebrow="/ EXPERIENCE"
          title="Experience & Training"
          subtitle="Remote software, ML engineering internships, and applied AI programs."
        />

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
                <p className="v2-eyebrow" style={{ marginBottom: '0.2rem' }}>
                  {formatDateRange(program.periodStart, program.periodEnd)}
                </p>
                <h3 className="v2-card-title">{program.title}</h3>
              </div>
              <Badge tone="secondary">Combined ML + AI Fluency</Badge>
            </div>

            <div className="v2-flyrank-metrics-grid">
              {program.sharedMetrics.map((metric) => (
                <div key={metric.label} className="v2-flyrank-metric-box">
                  <div className="v2-flyrank-metric-value">{metric.value}</div>
                  <div className="v2-flyrank-metric-label">{metric.label}</div>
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

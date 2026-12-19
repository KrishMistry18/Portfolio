import { Badge } from '../components/ui/Badge';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';
import { useReveal } from '../hooks/useReveal';
import type { JourneyCategory, JourneyStatus } from '../types/profile';

const categoryLabel: Record<JourneyCategory, string> = {
  education: 'Education',
  project: 'Project Build',
  internship: 'Internship',
  training: 'Training Track',
  leadership: 'Leadership',
  achievement: 'Achievement',
};

const categoryTone: Record<
  JourneyCategory,
  'neutral' | 'primary' | 'secondary' | 'success'
> = {
  education: 'primary',
  project: 'secondary',
  internship: 'success',
  training: 'secondary',
  leadership: 'primary',
  achievement: 'success',
};

const statusLabel: Record<JourneyStatus, string> = {
  completed: 'Completed',
  ongoing: 'Ongoing',
  active: 'Active',
  'in-development': 'In Development',
};

export function JourneyTimeline() {
  const { ref, revealed } = useReveal<HTMLDivElement>();

  return (
    <section id="journey" aria-labelledby="journey-heading" className="v2-section">
      <div
        ref={ref}
        className={`v2-container v2-reveal ${revealed ? 'v2-revealed' : ''}`.trim()}
      >
        <SectionHeader
          headingId="journey-heading"
          eyebrow="/ JOURNEY"
          title="Academic, Engineering & Leadership Timeline"
          subtitle="Chronological milestones preserved from the original portfolio and reconciled with verified internships, training, and active builds."
        />

        <ol className="v2-timeline">
          {profileData.journey.map((item) => (
            <li key={item.id} className="v2-timeline-item">
              <span className="v2-timeline-node" aria-hidden="true" />
              <div className="v2-timeline-card">
                <div className="v2-timeline-meta">
                  <span className="v2-timeline-date">{item.dateLabel}</span>
                  <div className="v2-timeline-badges">
                    <Badge tone={categoryTone[item.category]}>
                      {categoryLabel[item.category]}
                    </Badge>
                    <Badge
                      tone={
                        item.status === 'completed'
                          ? 'neutral'
                          : item.status === 'in-development'
                            ? 'secondary'
                            : 'success'
                      }
                    >
                      {statusLabel[item.status]}
                    </Badge>
                  </div>
                </div>

                <h3 className="v2-card-title">{item.title}</h3>
                <p className="v2-card-sub">{item.organization}</p>
                <p className="v2-muted" style={{ margin: 0 }}>
                  {item.summary}
                </p>

                {item.highlights.length > 0 ? (
                  <ul className="v2-plain-list">
                    {item.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                ) : null}

                {item.tags && item.tags.length > 0 ? (
                  <div className="v2-tag-row">
                    {item.tags.map((tag) => (
                      <Badge key={tag} tone="neutral">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

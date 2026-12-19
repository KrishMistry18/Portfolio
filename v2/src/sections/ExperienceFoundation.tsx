import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SmartImage } from '../components/ui/SmartImage';
import { profileData } from '../data/profile';
import { formatDateRange } from '../utils/format';

export function ExperienceFoundation() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="experience-heading"
          eyebrow="/ EXPERIENCE & LEADERSHIP"
          title="Verified Engineering & Community Track"
          subtitle="Internships, structured training programs, and leadership roles derived from canonical profile data."
        />

        <div className="v2-cards-grid">
          {profileData.experience.map((item) => (
            <Card key={`${item.company}-${item.role}`}>
              <div className="v2-exp-head">
                {item.logoPath ? (
                  <SmartImage
                    src={item.logoPath}
                    alt={`${item.company} logo`}
                    width={48}
                    height={48}
                    className="v2-org-logo"
                  />
                ) : null}
                <div>
                  <h3 className="v2-card-title">{item.role}</h3>
                  <p className="v2-card-sub">
                    {item.company} · {formatDateRange(item.start, item.end)}
                  </p>
                </div>
                <Badge tone={item.programType === 'internship' ? 'primary' : 'secondary'}>
                  {item.programType}
                </Badge>
              </div>
              <p className="v2-muted">{item.summary}</p>
            </Card>
          ))}
        </div>

        <h3 className="v2-subsection-title">Leadership</h3>
        <div className="v2-cards-grid">
          {profileData.leadership.map((item) => (
            <Card key={`${item.role}-${item.organization}`} elevated>
              <div className="v2-exp-head">
                {item.logoPath ? (
                  <SmartImage
                    src={item.logoPath}
                    alt={`${item.organization} emblem`}
                    width={48}
                    height={48}
                    className="v2-org-logo"
                  />
                ) : null}
                <div>
                  <h4 className="v2-card-title">{item.role}</h4>
                  <p className="v2-card-sub">
                    {item.organization} · {formatDateRange(item.start, item.end)}
                  </p>
                </div>
                <Badge tone={item.status === 'active' ? 'success' : 'neutral'}>
                  {item.status}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

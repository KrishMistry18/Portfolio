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
          eyebrow="/ EXPERIENCE · PENDING P5 REDESIGN"
          title="Verified Engineering & Training Track"
          subtitle="Internships and structured training programs derived from canonical profile data; interactive flip-card showcase scheduled for Phase P5."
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
      </div>
    </section>
  );
}

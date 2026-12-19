import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SmartImage } from '../components/ui/SmartImage';
import { profileData } from '../data/profile';
import { formatDateRange } from '../utils/format';

export function LeadershipSection() {
  return (
    <section
      id="leadership"
      aria-labelledby="leadership-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="leadership-heading"
          eyebrow="/ LEADERSHIP & COMMUNITY · PENDING P6 REDESIGN"
          title="Campus Leadership & Social Impact"
          subtitle="Verified community roles preserved from the canonical profile; full showcase scheduled for Phase P6."
        />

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
                  <h3 className="v2-card-title">{item.role}</h3>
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

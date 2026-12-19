import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';

export function ActivityBoundary() {
  return (
    <section id="activity" aria-labelledby="activity-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="activity-heading"
          eyebrow="/ CODING ACTIVITY · PENDING P8 MIGRATION"
          title="GitHub & LeetCode Telemetry"
          subtitle="Live activity charts remain in the legacy portfolio while resilient serverless proxies replace broken third-party image widgets in Phase P8."
        />

        <div className="v2-cards-grid">
          <Card>
            <div className="v2-card-top">
              <h3 className="v2-card-title">GitHub Activity &amp; Contributions</h3>
              <Badge tone="secondary">Scheduled for P8</Badge>
            </div>
            <p className="v2-muted">
              Target destination for resilient GitHub contribution stats without relying
              on third-party HTTP 402 endpoints. Legacy implementation remains preserved in
              the root app.
            </p>
            <p className="v2-muted" style={{ marginTop: 'auto' }}>
              <a
                href={profileData.contact.github}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-inline-link"
              >
                View GitHub Profile ↗
              </a>
            </p>
          </Card>

          <Card>
            <div className="v2-card-top">
              <h3 className="v2-card-title">LeetCode Problem Solving</h3>
              <Badge tone="secondary">Scheduled for P8</Badge>
            </div>
            <p className="v2-muted">
              Preserves legacy LeetCode card data and cached/serverless fallback strategy
              without fabricating live contest metrics.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}

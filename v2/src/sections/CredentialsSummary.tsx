import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';
import { resolvePublicAsset } from '../utils/format';

export function CredentialsSummary() {
  return (
    <section
      id="trophy-room"
      aria-labelledby="trophy-room-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="trophy-room-heading"
          eyebrow="/ TROPHY ROOM & CREDENTIALS · PENDING P6 REDESIGN"
          title="Achievements & Privacy-Reviewed Credentials"
          subtitle="Only privacy-reviewed public assets (including the redacted public résumé PDF and clean certificate previews) reside in v2/public; full Trophy Room gallery arrives in Phase P6."
        />

        <div className="v2-cards-grid">
          <Card>
            <div className="v2-card-top">
              <h3 className="v2-card-title">Achievements</h3>
              <Badge tone="neutral">{profileData.achievements.length} logged</Badge>
            </div>
            <ul className="v2-plain-list">
              {profileData.achievements.slice(0, 8).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {profileData.profile.publicResumePath ? (
              <p className="v2-muted" style={{ marginTop: '0.5rem' }}>
                <a
                  href={resolvePublicAsset(profileData.profile.publicResumePath)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-inline-link"
                >
                  Open redacted public résumé PDF ↗
                </a>
              </p>
            ) : null}
          </Card>

          <Card>
            <div className="v2-card-top">
              <h3 className="v2-card-title">Technical Stack</h3>
              <Badge tone="primary">
                {Object.keys(profileData.skills).length} domains
              </Badge>
            </div>
            <div className="v2-skills-list">
              {Object.entries(profileData.skills).map(([domain, skills]) => (
                <div key={domain}>
                  <strong>{domain}:</strong>{' '}
                  <span className="v2-muted">{skills.join(', ')}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

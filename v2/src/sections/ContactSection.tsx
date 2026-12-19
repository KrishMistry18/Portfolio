import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';
import { resolvePublicAsset } from '../utils/format';

export function ContactSection() {
  const { contact, profile } = profileData;

  return (
    <section id="contact" aria-labelledby="contact-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="contact-heading"
          eyebrow="/ CONTACT · PENDING P8 REDESIGN"
          title="Connect & Opportunities"
          subtitle="Direct channels derived from canonical contact records. Full interactive contact flow and résumé modal parity arrive in Phase P8."
        />

        <div className="v2-contact-grid">
          <Card elevated className="v2-contact-primary">
            <div className="v2-card-top">
              <h3 className="v2-card-title">Direct Channels</h3>
              <Badge tone="success">{profile.availability}</Badge>
            </div>
            <p className="v2-muted">
              Open to AI/ML engineering internships, full-stack systems roles, and
              technical collaborations based in {profile.location}.
            </p>
            <div className="v2-hero-cta-row">
              <a href={`mailto:${contact.email}`} className="v2-btn v2-btn-primary">
                <span>Email {contact.email}</span>
              </a>
              {profile.publicResumePath ? (
                <a
                  href={resolvePublicAsset(profile.publicResumePath)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-btn v2-btn-secondary"
                >
                  <span>Download Résumé (Public PDF)</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ) : null}
            </div>
          </Card>

          <Card>
            <h3 className="v2-card-title">Verified Profiles</h3>
            <ul className="v2-contact-list">
              <li>
                <span className="v2-meta-label">GitHub</span>
                <a
                  href={contact.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-inline-link"
                >
                  github.com/KrishMistry18 ↗
                </a>
              </li>
              <li>
                <span className="v2-meta-label">LinkedIn</span>
                <a
                  href={contact.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-inline-link"
                >
                  linkedin.com/in/krishmistry18 ↗
                </a>
              </li>
              <li>
                <span className="v2-meta-label">Email</span>
                <a href={`mailto:${contact.email}`} className="v2-inline-link">
                  {contact.email}
                </a>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}

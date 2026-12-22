import { Badge } from '../components/ui/Badge';
import { SmartImage } from '../components/ui/SmartImage';
import { getHeroStats, profileData } from '../data/profile';
import { resolvePublicAsset } from '../utils/format';

interface HeroSectionProps {
  onOpenResume?: (triggerEl: HTMLElement) => void;
}

export function HeroSection({ onOpenResume }: HeroSectionProps) {
  const { profile, education, contact } = profileData;
  const stats = getHeroStats();

  return (
    <section
      id="home"
      aria-labelledby="home-heading"
      className="v2-section v2-hero-section"
    >
      <div className="v2-container">
        <div className="v2-hero-grid">
          <div className="v2-hero-copy">
            <div className="v2-hero-meta-row">
              <span className="v2-availability-pill">
                <span className="v2-status-dot" aria-hidden="true" />
                <span>{profile.availability}</span>
              </span>
              <span className="v2-hero-location">
                {profile.location} · {education.shortName}
              </span>
            </div>

            <h1 id="home-heading" className="v2-hero-title">
              {profile.name}
            </h1>

            <p className="v2-hero-role">{profile.title}</p>

            <p className="v2-hero-supporting">{profile.supportingStatement}</p>

            <div className="v2-hero-cta-row">
              <a href="#work" className="v2-btn v2-btn-primary">
                <span>Explore My Work</span>
                <span aria-hidden="true">→</span>
              </a>
              {profile.publicResumePath ? (
                onOpenResume ? (
                  <button
                    type="button"
                    className="v2-btn v2-btn-secondary"
                    data-testid="hero-resume-btn"
                    onClick={(e) => onOpenResume(e.currentTarget)}
                  >
                    <span>Résumé</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                ) : (
                  <a
                    href={resolvePublicAsset(profile.publicResumePath)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v2-btn v2-btn-secondary"
                  >
                    <span>Download Résumé</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )
              ) : null}
            </div>

            <div className="v2-hero-social-row" aria-label="Professional profiles and contact">
              <a
                href={contact.github}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-social-link"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                </svg>
                <span>GitHub</span>
              </a>
              <a
                href={contact.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-social-link"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
                </svg>
                <span>LinkedIn</span>
              </a>
              <a href={`mailto:${contact.email}`} className="v2-social-link">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span>{contact.email}</span>
              </a>
            </div>
          </div>

          <div className="v2-hero-portrait-col">
            <figure className="v2-portrait-frame">
              <div className="v2-portrait-ambient" aria-hidden="true" />
              <span className="v2-corner v2-corner-tl" aria-hidden="true" />
              <span className="v2-corner v2-corner-tr" aria-hidden="true" />
              <span className="v2-corner v2-corner-bl" aria-hidden="true" />
              <span className="v2-corner v2-corner-br" aria-hidden="true" />
              <SmartImage
                src={profile.avatarPath}
                optimizedSrc={profile.avatarOptimizedPath}
                alt={`Portrait photograph of ${profile.name}, ${profile.title}`}
                width={896}
                height={1196}
                loading="eager"
                fetchPriority="high"
                className="v2-hero-photo"
              />
              <figcaption className="v2-portrait-caption">
                <span>{education.degree}</span>
                <Badge tone="primary">Class of {stats.graduationYear}</Badge>
              </figcaption>
            </figure>
          </div>
        </div>

        <dl className="v2-hero-stats" aria-label="Verified academic and engineering metrics">
          <div className="v2-stat-card">
            <dt className="v2-stat-label">Academic Standing</dt>
            <dd className="v2-stat-val">{stats.cgpaLabel} CGPA</dd>
            <dd className="v2-stat-note">
              {education.degree} · Class of {stats.graduationYear}
            </dd>
          </div>

          <div className="v2-stat-card">
            <dt className="v2-stat-label">Industry Experience</dt>
            <dd className="v2-stat-val">
              {stats.completedInternships} Internships
            </dd>
            <dd className="v2-stat-note">
              +{stats.completedTrainings} completed AI training program
            </dd>
          </div>

          <div className="v2-stat-card">
            <dt className="v2-stat-label">Engineering Builds</dt>
            <dd className="v2-stat-val">
              {stats.completedProjects} Projects
            </dd>
            <dd className="v2-stat-note">
              +{stats.inDevelopmentProjects} active in development (Symphonix)
            </dd>
          </div>

          <div className="v2-stat-card">
            <dt className="v2-stat-label">Current Focus</dt>
            <dd className="v2-stat-val">GPU Governance</dd>
            <dd className="v2-stat-note">
              Building Symphonix &amp; graduating {stats.graduationYear}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SmartImage } from '../components/ui/SmartImage';
import {
  getCompletedInternshipCount,
  getCompletedProjectCount,
  getCompletedTrainingCount,
  getInDevelopmentProjectCount,
  profileData,
} from '../data/profile';
import { resolvePublicAsset } from '../utils/format';

export function HeroFoundation() {
  const { profile, education, contact } = profileData;
  const completedInternships = getCompletedInternshipCount();
  const completedTrainings = getCompletedTrainingCount();
  const completedProjects = getCompletedProjectCount();
  const inDevProjects = getInDevelopmentProjectCount();

  return (
    <section id="overview" aria-labelledby="overview-heading" className="v2-section">
      <div className="v2-container">
        <div className="v2-hero-grid">
          <div className="v2-hero-copy">
            <Badge tone="success">{profile.availability}</Badge>
            <p className="v2-eyebrow" style={{ marginTop: '1rem' }}>
              {profile.location} · {education.shortName}
            </p>
            <h1 id="overview-heading" className="v2-hero-title">
              {profile.name}
            </h1>
            <p className="v2-hero-role">{profile.title}</p>
            <p className="v2-hero-tagline">{profile.tagline}</p>

            <div className="v2-hero-links">
              <a href="#projects" className="v2-btn v2-btn-primary">
                Project Inventory ({profileData.projects.length})
              </a>
              {profile.publicResumePath ? (
                <a
                  href={resolvePublicAsset(profile.publicResumePath)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-btn v2-btn-secondary"
                >
                  Résumé (Public PDF)
                </a>
              ) : null}
              <a
                href={contact.github}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn v2-btn-secondary"
              >
                GitHub
              </a>
              <a
                href={contact.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn v2-btn-secondary"
              >
                LinkedIn
              </a>
            </div>
          </div>

          <div className="v2-hero-photo-wrap">
            <SmartImage
              src={profile.avatarPath}
              optimizedSrc={profile.avatarOptimizedPath}
              alt={`${profile.name} portrait`}
              width={896}
              height={1196}
              loading="eager"
              className="v2-hero-photo"
            />
          </div>
        </div>

        <div className="v2-stats-grid" style={{ marginTop: '2rem' }}>
          <Card>
            <p className="v2-stat-val">
              {education.cgpa}/{education.cgpaScale}
            </p>
            <p className="v2-stat-label">
              {education.degree} · Class of {education.graduationYear}
            </p>
          </Card>
          <Card>
            <p className="v2-stat-val">{completedInternships}</p>
            <p className="v2-stat-label">
              Completed Internships (+{completedTrainings} Training Track)
            </p>
          </Card>
          <Card>
            <p className="v2-stat-val">{completedProjects}</p>
            <p className="v2-stat-label">
              Completed Projects (+{inDevProjects} In Development)
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}

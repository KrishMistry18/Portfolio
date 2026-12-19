import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SmartImage } from '../components/ui/SmartImage';
import {
  getCompletedProjectCount,
  getInDevelopmentProjectCount,
  profileData,
} from '../data/profile';
import { formatIsoDate } from '../utils/format';

export function ProjectsFoundation() {
  const completedCount = getCompletedProjectCount();
  const inDevCount = getInDevelopmentProjectCount();

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="work-heading"
          eyebrow="/ WORK & PROJECTS · PENDING P3 REDESIGN"
          title={`Canonical Project Registry (${completedCount} Completed, ${inDevCount} In Development)`}
          subtitle="Genuine project screenshots preserved from P1; full featured showcase and technical case studies scheduled for Phase P3."
        />

        <div className="v2-projects-grid">
          {profileData.projects.map((project) => (
            <Card key={project.name}>
              {project.imagePath ? (
                <div className="v2-project-thumb">
                  <SmartImage
                    src={project.imagePath}
                    optimizedSrc={project.optimizedImagePath}
                    alt={`${project.name} application screenshot`}
                    className="v2-project-img"
                  />
                </div>
              ) : (
                <div className="v2-project-placeholder">
                  <span>
                    {project.status === 'in-development'
                      ? 'In Development — No Public Screenshot Yet'
                      : `${project.fullTitle ?? project.name} — Screenshot Pending Capture`}
                  </span>
                </div>
              )}

              <div className="v2-card-top">
                <div>
                  <h3 className="v2-card-title">{project.name}</h3>
                  {project.fullTitle || project.period ? (
                    <p className="v2-card-sub">
                      {[project.fullTitle, project.period ? formatIsoDate(project.period) : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ) : null}
                </div>
                <Badge
                  tone={
                    project.status === 'in-development'
                      ? 'secondary'
                      : 'success'
                  }
                >
                  {project.status}
                </Badge>
              </div>

              <p className="v2-muted">{project.description}</p>

              <div className="v2-tag-row">
                {project.technologies.map((tech) => (
                  <Badge key={tech} tone="primary">
                    {tech}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

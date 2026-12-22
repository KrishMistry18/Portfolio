import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { SmartImage } from '../ui/SmartImage';
import { ProjectActionLink, ProjectBrandCover } from './FlagshipShowcase';
import type { ProjectEntry } from '../../types/profile';

interface ProjectDirectoryCardProps {
  project: ProjectEntry;
  showFeaturedBadge: boolean;
}

export function ProjectDirectoryCard({
  project,
  showFeaturedBadge,
}: ProjectDirectoryCardProps) {
  const isInDev = project.status === 'in-development';

  return (
    <Card className="v2-dir-card" data-project-slug={project.slug}>
      {project.imagePath ? (
        <div className="v2-project-thumb">
          <SmartImage
            src={project.imagePath}
            optimizedSrc={project.optimizedImagePath}
            alt={`${project.name} application screenshot`}
            width={1200}
            height={600}
            loading="lazy"
            className="v2-project-img"
          />
        </div>
      ) : (
        <ProjectBrandCover project={project} />
      )}

      <div className="v2-card-top">
        <div>
          <h4 className="v2-card-title">{project.name}</h4>
          {project.imagePath && project.subtitle ? (
            <p className="v2-card-sub">{project.subtitle}</p>
          ) : null}
        </div>
        {(showFeaturedBadge || isInDev) ? (
          <div className="v2-tag-row" style={{ justifyContent: 'flex-end' }}>
            {showFeaturedBadge ? <Badge tone="primary">Featured</Badge> : null}
            {isInDev ? <Badge tone="secondary">In Development</Badge> : null}
          </div>
        ) : null}
      </div>

      <p className="v2-muted">{project.description}</p>

      <div className="v2-tag-row" role="group" aria-label={`${project.name} stack`}>
        {project.technologies.slice(0, 4).map((tech) => (
          <Badge key={tech} tone="neutral">
            {tech}
          </Badge>
        ))}
      </div>

      <div className="v2-dir-actions">
        <a
          href={`/work/${project.slug}`}
          data-case-study-trigger={project.slug}
          className="v2-btn v2-btn-primary"
        >
          <span>View Case Study</span>
          <span aria-hidden="true">→</span>
        </a>

        {project.demoStatus === 'live' && project.liveUrl ? (
          <ProjectActionLink href={project.liveUrl} label="Live Demo" />
        ) : null}

        {project.repoAccess === 'public' && project.repoUrl ? (
          <ProjectActionLink href={project.repoUrl} label="GitHub" />
        ) : null}
      </div>
    </Card>
  );
}

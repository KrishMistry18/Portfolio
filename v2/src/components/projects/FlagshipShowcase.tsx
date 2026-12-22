import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { SmartImage } from '../ui/SmartImage';
import type { ProjectCategory, ProjectEntry } from '../../types/profile';

interface FlagshipShowcaseProps {
  projects: ProjectEntry[];
}

const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  'ai-ml': 'AI / ML',
  'full-stack': 'Full-Stack',
  mobile: 'Mobile',
  'data-engineering': 'Data Engineering',
  'other-engineering': 'Systems',
};

export function ProjectActionLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="v2-btn v2-btn-secondary"
    >
      <span>{label}</span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export function ProjectBrandCover({ project }: { project: ProjectEntry }) {
  const categoryLabel = CATEGORY_LABELS[project.category] ?? project.category;
  return (
    <div className="v2-project-thumb v2-project-brand-cover" data-project-brand={project.slug}>
      <div className="v2-project-brand-inner">
        <span className="v2-project-brand-kicker">{categoryLabel}</span>
        <strong className="v2-project-brand-name">{project.name}</strong>
        {project.subtitle ? (
          <span className="v2-project-brand-sub">{project.subtitle}</span>
        ) : null}
      </div>
    </div>
  );
}

export function FlagshipShowcase({ projects }: FlagshipShowcaseProps) {
  return (
    <div className="v2-featured-grid">
      {projects.map((project) => {
        const isInDev = project.status === 'in-development';
        const isHeritage = project.slug === 'heritageguide';
        const categoryLabel = CATEGORY_LABELS[project.category] ?? project.category;

        return (
          <Card
            key={project.slug}
            elevated
            className="v2-featured-card"
            data-project-slug={project.slug}
          >
            {project.imagePath ? (
              <div className="v2-project-thumb v2-flagship-thumb">
                <SmartImage
                  src={project.imagePath}
                  optimizedSrc={project.optimizedImagePath}
                  alt={`${project.name} application screenshot`}
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="v2-project-img"
                />
              </div>
            ) : (
              <ProjectBrandCover project={project} />
            )}

            <div className="v2-featured-meta">
              <span className="v2-eyebrow" style={{ margin: 0 }}>
                {categoryLabel}
              </span>
              <div className="v2-tag-row">
                {isInDev ? (
                  <Badge tone="secondary">In Development</Badge>
                ) : isHeritage ? (
                  <Badge tone="success">Colloquium ’25 2nd Prize</Badge>
                ) : project.periodLabel ? (
                  <Badge tone="neutral">{project.periodLabel}</Badge>
                ) : null}
              </div>
            </div>

            <div className="v2-featured-heading-group">
              <h3 className="v2-featured-title">{project.name}</h3>
              {project.imagePath && project.subtitle ? (
                <p className="v2-card-sub">{project.subtitle}</p>
              ) : null}
            </div>

            <p className="v2-muted">{project.description}</p>

            <div className="v2-tag-row" role="group" aria-label={`${project.name} primary stack`}>
              {project.technologies.slice(0, 4).map((tech) => (
                <Badge key={tech} tone="neutral">
                  {tech}
                </Badge>
              ))}
            </div>

            <div className="v2-flagship-actions" style={{ marginTop: 'auto' }}>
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
      })}
    </div>
  );
}

import { useState } from 'react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { SmartImage } from '../ui/SmartImage';
import type { ProjectEntry } from '../../types/profile';

interface ProjectDirectoryCardProps {
  project: ProjectEntry;
  showFeaturedBadge: boolean;
}

export function ProjectDirectoryCard({
  project,
  showFeaturedBadge,
}: ProjectDirectoryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `project-details-${project.slug}`;

  return (
    <Card className="v2-dir-card">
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
        <div className="v2-project-placeholder">
          <span>
            {project.status === 'in-development'
              ? `${project.name} — In Development (Architecture Brief Available)`
              : `${project.name} — System Architecture Available in Case Study`}
          </span>
        </div>
      )}

      <div className="v2-card-top">
        <div>
          <h4 className="v2-card-title">{project.name}</h4>
          <p className="v2-card-sub">
            {project.subtitle ?? project.fullTitle ?? project.category}
          </p>
        </div>
        <div className="v2-tag-row" style={{ justifyContent: 'flex-end' }}>
          {showFeaturedBadge ? <Badge tone="primary">Featured</Badge> : null}
          <Badge
            tone={project.status === 'in-development' ? 'secondary' : 'success'}
          >
            {project.status}
          </Badge>
        </div>
      </div>

      <p className="v2-muted">{project.description}</p>

      <div className="v2-tag-row" aria-label={`${project.name} stack`}>
        {project.technologies.map((tech) => (
          <Badge key={tech} tone="neutral">
            {tech}
          </Badge>
        ))}
      </div>

      <div className="v2-dir-expand-row">
        <button
          type="button"
          className="v2-btn v2-btn-secondary v2-dir-details-btn"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? 'Hide Engineering Details' : 'Engineering Details'}</span>
          <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
        </button>
      </div>

      {expanded ? (
        <div id={detailsId} className="v2-dir-details-panel">
          <ul className="v2-plain-list">
            {project.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
          {project.hardestDecision ? (
            <p className="v2-dir-decision">
              <strong>Key technical decision:</strong> {project.hardestDecision}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="v2-dir-actions">
        <a
          href={`#/work/${project.slug}`}
          data-case-study-trigger={project.slug}
          className="v2-btn v2-btn-primary"
        >
          <span>Case Study</span>
          <span aria-hidden="true">→</span>
        </a>

        {project.repoAccess === 'public' && project.repoUrl ? (
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="v2-btn v2-btn-secondary"
          >
            <span>GitHub</span>
            <span aria-hidden="true">↗</span>
          </a>
        ) : null}

        {project.demoStatus === 'live' && project.liveUrl ? (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="v2-btn v2-btn-secondary"
          >
            <span>Live Demo</span>
            <span aria-hidden="true">↗</span>
          </a>
        ) : null}
      </div>

      {project.demoStatus !== 'live' && project.demoStatusNote ? (
        <p className="v2-muted" style={{ fontSize: '0.78rem' }}>
          {project.demoStatusNote}
        </p>
      ) : null}
    </Card>
  );
}

import { useId, useState } from 'react';
import type { ExperienceEntry } from '../../types/profile';
import { formatDateRange } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { SmartImage } from '../ui/SmartImage';

interface ExperienceCardProps {
  item: ExperienceEntry;
  onOpenCredential?: (credentialId: string, triggerEl: HTMLElement) => void;
}

export function ExperienceCard({ item, onOpenCredential }: ExperienceCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const isInternship = item.programType === 'internship';

  return (
    <Card
      elevated={expanded}
      className={`v2-exp-card ${expanded ? 'is-expanded' : ''}`}
    >
      <div className="v2-exp-head">
        {item.logoPath ? (
          <SmartImage
            src={item.logoPath}
            optimizedSrc={item.logoOptimizedPath}
            alt={`${item.company} organization logo`}
            width={48}
            height={48}
            className="v2-org-logo"
          />
        ) : null}

        <div className="v2-exp-title-group">
          <div className="v2-tag-row" style={{ marginBottom: '0.35rem' }}>
            <Badge tone={isInternship ? 'primary' : 'secondary'}>
              {isInternship ? 'Internship' : 'Structured AI Training'}
            </Badge>
            <Badge tone="success">
              {item.status === 'completed' ? 'Completed' : 'Active'}
            </Badge>
            {item.mode ? <Badge tone="neutral">{item.mode}</Badge> : null}
          </div>
          <h3 className="v2-card-title">{item.role}</h3>
          <p className="v2-card-sub">
            {item.company} · {formatDateRange(item.start, item.end)}
            {item.durationLabel ? ` · ${item.durationLabel}` : ''}
          </p>
        </div>
      </div>

      <p className="v2-exp-summary">{item.summary}</p>

      {item.capstoneTitle ? (
        <div className="v2-exp-track-callout">
          <span className="v2-meta-label">Accepted ML Capstone</span>
          <p className="v2-exp-callout-text">{item.capstoneTitle}</p>
        </div>
      ) : null}

      {typeof item.verifiedCourseCount === 'number' ? (
        <div className="v2-exp-track-callout">
          <span className="v2-meta-label">Program Coursework</span>
          <p className="v2-exp-callout-text">
            {item.verifiedCourseCount} Anthropic Academy courses completed within this track
          </p>
        </div>
      ) : null}

      <div className="v2-tag-row" aria-label="Primary technologies and capabilities">
        {item.technologies.map((tech) => (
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
          data-testid={`exp-expand-${item.id}`}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? 'Hide Engineering Details' : 'View Engineering Details'}</span>
          <span aria-hidden="true">{expanded ? '▴' : '↻'}</span>
        </button>

        {item.completionCredentialId && onOpenCredential ? (
          <button
            type="button"
            className="v2-btn v2-btn-secondary v2-dir-details-btn"
            data-testid={`exp-cert-${item.id}`}
            onClick={(e) => onOpenCredential(item.completionCredentialId!, e.currentTarget)}
          >
            View Completion Certificate
          </button>
        ) : null}
      </div>

      {expanded ? (
        <div
          id={detailsId}
          className="v2-exp-details"
          data-testid={`exp-details-${item.id}`}
        >
          {item.organizationFull ? (
            <p className="v2-mono-label" style={{ margin: '0 0 0.5rem' }}>
              {item.organizationFull}
            </p>
          ) : null}

          <p className="v2-meta-label" style={{ marginBottom: '0.4rem' }}>
            Engineering Contributions &amp; Workflow
          </p>
          <ul className="v2-bullet-list">
            {item.highlights.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>

          {item.capabilities && item.capabilities.length > 0 ? (
            <div style={{ marginTop: '0.75rem' }}>
              <p className="v2-meta-label" style={{ marginBottom: '0.35rem' }}>
                Engineering Focus Areas
              </p>
              <div className="v2-tag-row">
                {item.capabilities.map((cap) => (
                  <Badge key={cap} tone="primary">
                    {cap}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {item.documentStatusNote ? (
            <p className="v2-exp-doc-note">{item.documentStatusNote}</p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

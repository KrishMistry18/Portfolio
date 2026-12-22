import { useId, useState } from 'react';
import type { ExperienceEntry } from '../../types/profile';
import { formatDateRange } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Card, ExpandToggleButton } from '../ui/Card';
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
          <div className="v2-card-top">
            <h3 className="v2-card-title">{item.role}</h3>
            <Badge tone={isInternship ? 'primary' : 'secondary'}>
              {isInternship ? 'Internship' : 'AI Training'}
            </Badge>
          </div>
          <p className="v2-card-sub">
            {item.company} · {formatDateRange(item.start, item.end)}
            {item.mode ? ` · ${item.mode}` : ''}
          </p>
        </div>
      </div>

      <p className="v2-exp-summary">{item.summary}</p>

      {item.capstoneTitle ? (
        <p className="v2-exp-meta-inline">
          <strong>Capstone:</strong> {item.capstoneTitle}
        </p>
      ) : null}

      {typeof item.verifiedCourseCount === 'number' ? (
        <p className="v2-exp-meta-inline">
          <strong>Coursework:</strong> {item.verifiedCourseCount} Anthropic Academy courses completed
        </p>
      ) : null}

      <div className="v2-tag-row" role="group" aria-label="Primary technologies">
        {item.technologies.slice(0, 4).map((tech) => (
          <Badge key={tech} tone="neutral">
            {tech}
          </Badge>
        ))}
      </div>

      <div className="v2-dir-expand-row">
        <ExpandToggleButton
          expanded={expanded}
          controlsId={detailsId}
          label={expanded ? 'Hide Details' : 'Details'}
          testId={`exp-expand-${item.id}`}
          onToggle={() => setExpanded((prev) => !prev)}
        />

        {item.completionCredentialId && onOpenCredential ? (
          <button
            type="button"
            className="v2-btn v2-btn-secondary v2-dir-details-btn"
            data-testid={`exp-cert-${item.id}`}
            onClick={(e) => onOpenCredential(item.completionCredentialId!, e.currentTarget)}
          >
            View Certificate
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

          <ul className="v2-bullet-list">
            {item.highlights.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>

          {item.capabilities && item.capabilities.length > 0 ? (
            <div className="v2-tag-row" style={{ marginTop: '0.75rem' }}>
              {item.capabilities.map((cap) => (
                <Badge key={cap} tone="primary">
                  {cap}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

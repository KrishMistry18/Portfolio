import { useId, useState } from 'react';
import { profileData, resolveCategoryEvidenceSummary, resolveSkillItemEvidence } from '../../data/profile';
import type { SkillCategoryCatalog, SkillClassification } from '../../types/profile';
import { Badge } from '../ui/Badge';
import { Card, ExpandToggleButton } from '../ui/Card';

interface SkillCategoryCardProps {
  category: SkillCategoryCatalog;
  classificationFilter: 'all' | SkillClassification;
}

const EVIDENCE_BADGE_LABELS: Record<string, string> = {
  'completed-project': 'Completed Project',
  'in-development-prototype': 'In-Development Prototype',
  internship: 'Internship',
  'coursework-foundational': 'Coursework / Résumé',
};

function EvidenceLinks({
  ev,
  inDevSuffix,
  labLabel,
  withExpRole,
}: {
  ev: ReturnType<typeof resolveSkillItemEvidence>;
  inDevSuffix: string;
  labLabel: string;
  withExpRole?: boolean;
}) {
  return (
    <>
      {ev.projects.map((proj) => (
        <a
          key={proj.slug}
          href={`#/work/${proj.slug}`}
          className={`v2-evidence-link ${proj.status === 'in-development' ? 'is-indev' : ''}`}
        >
          {proj.name}
          {proj.status === 'in-development' ? inDevSuffix : ''}
        </a>
      ))}
      {ev.hasLab ? (
        <a href="#lab" className="v2-evidence-link">
          {labLabel}
        </a>
      ) : null}
      {ev.experiences.map((exp) => (
        <a key={exp.id} href="#experience" className="v2-evidence-link is-exp">
          {withExpRole ? `${exp.company} (${exp.role})` : exp.company}
        </a>
      ))}
    </>
  );
}

export function SkillCategoryCard({
  category,
  classificationFilter,
}: SkillCategoryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();

  const visibleItems =
    classificationFilter === 'all'
      ? category.items
      : category.items.filter((item) => item.classification === classificationFilter);

  if (visibleItems.length === 0) {
    return null;
  }

  const isFoundationalFilter = classificationFilter === 'foundational';
  const filteredCategory: SkillCategoryCatalog = {
    ...category,
    items: visibleItems,
  };
  const evidence = isFoundationalFilter
    ? { projects: [], hasLab: false, experiences: [] }
    : resolveCategoryEvidenceSummary(filteredCategory, profileData);
  const verifiedCount = visibleItems.filter((i) => i.classification === 'verified').length;
  const foundationalCount = visibleItems.filter(
    (i) => i.classification === 'foundational'
  ).length;

  return (
    <Card className="v2-skill-card" data-testid={`skill-category-${category.id}`}>
      <div className="v2-card-top">
        <div>
          <h3 className="v2-card-title">{category.title}</h3>
        </div>
        <div className="v2-tag-row">
          {verifiedCount > 0 ? (
            <Badge tone="primary">{verifiedCount} Verified</Badge>
          ) : null}
          {foundationalCount > 0 ? (
            <Badge tone="neutral">{foundationalCount} Foundational</Badge>
          ) : null}
        </div>
      </div>

      <p className="v2-skill-summary">{category.capabilitySummary}</p>

      <div className="v2-tag-row" aria-label={`${category.title} skills`}>
        {visibleItems.map((item) => (
          <span
            key={item.id}
            className={[
              'v2-skill-chip',
              item.classification === 'foundational' ? 'is-foundational' : 'is-verified',
              item.kind === 'capability' ? 'is-capability' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span>{item.name}</span>
            {item.kind === 'capability' ? (
              <span className="v2-skill-kind-tag">Capability</span>
            ) : item.classification === 'foundational' ? (
              <span className="v2-skill-kind-tag">Foundational</span>
            ) : null}
          </span>
        ))}
      </div>

      {!isFoundationalFilter &&
      (evidence.projects.length > 0 || evidence.hasLab || evidence.experiences.length > 0) ? (
        <div className="v2-skill-evidence-strip">
          <span className="v2-meta-label">
            Related Project &amp; Track Context (varies by skill):
          </span>
          <div className="v2-skill-evidence-links">
            <EvidenceLinks
              ev={{
                ...evidence,
                projects: evidence.projects.slice(0, 4),
              }}
              inDevSuffix=" (In Dev)"
              labLabel="Interactive Lab"
            />
          </div>
        </div>
      ) : null}

      <div className="v2-dir-expand-row">
        <ExpandToggleButton
          expanded={expanded}
          controlsId={detailsId}
          label={expanded ? 'Hide Evidence Mapping' : 'Show Evidence Mapping'}
          testId={`skill-expand-${category.id}`}
          onToggle={() => setExpanded((prev) => !prev)}
        />
      </div>

      {expanded ? (
        <div
          id={detailsId}
          className="v2-skill-evidence-drawer"
          data-testid={`skill-details-${category.id}`}
        >
          <ul className="v2-skill-evidence-list">
            {visibleItems.map((item) => {
              const itemEv = resolveSkillItemEvidence(item, profileData);
              return (
                <li key={item.id} className="v2-skill-evidence-item">
                  <div className="v2-skill-evidence-item-head">
                    <strong>{item.name}</strong>
                    <span className="v2-mono-label">
                      {item.evidenceTypes
                        .map((ev) => EVIDENCE_BADGE_LABELS[ev] ?? ev)
                        .join(' · ')}
                    </span>
                  </div>
                  <div className="v2-skill-evidence-item-refs">
                    <EvidenceLinks
                      ev={itemEv}
                      inDevSuffix=" (In Development)"
                      labLabel="Interactive Lab (#lab)"
                      withExpRole
                    />
                    {item.evidenceNote ? (
                      <span className="v2-muted" style={{ fontSize: '0.82rem' }}>
                        {item.evidenceNote}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}

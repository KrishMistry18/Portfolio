import type { SkillCatalogItem } from '../../types/profile';

export type SkillAccent = 'blue' | 'sky' | 'emerald' | 'violet' | 'amber' | 'cyan' | 'slate';

export interface SkillDomainGroup {
  id: string;
  title: string;
  accent: SkillAccent;
  items: SkillCatalogItem[];
}

interface SkillCategoryCardProps {
  group: SkillDomainGroup;
}

function DomainGlyph({ id }: { id: string }) {
  switch (id) {
    case 'programming-languages':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case 'frontend':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect width="20" height="14" x="2" y="3" rx="2" />
          <line x1="8" x2="16" y1="21" y2="21" />
          <line x1="12" x2="12" y1="17" y2="21" />
        </svg>
      );
    case 'backend':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect width="20" height="8" x="2" y="2" rx="2" />
          <rect width="20" height="8" x="2" y="14" rx="2" />
        </svg>
      );
    case 'ai-ml':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      );
    case 'databases':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14a9 3 0 0 0 18 0V5" />
          <path d="M3 12a9 3 0 0 0 18 0" />
        </svg>
      );
    case 'mobile':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect width="14" height="20" x="5" y="2" rx="2" />
          <path d="M12 18h.01" />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
  }
}

export function SkillCategoryCard({ group }: SkillCategoryCardProps) {
  return (
    <div
      className={`v2-skill-group is-accent-${group.accent}`}
      data-testid={`skill-category-${group.id}`}
    >
      <div className="v2-skill-group-head">
        <span className="v2-skill-group-icon">
          <DomainGlyph id={group.id} />
        </span>
        <h3 className="v2-skill-group-title">{group.title}</h3>
      </div>

      <div className="v2-tag-row" role="group" aria-label={`${group.title} technologies`}>
        {group.items.map((item) => (
          <span key={item.id} className="v2-tech-pill">
            {item.name}
          </span>
        ))}
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  getProjectCategoryCounts,
  getProjectsByCategory,
  PROJECT_CATEGORY_OPTIONS,
  profileData,
} from '../../data/profile';
import type { ProjectCategory } from '../../types/profile';
import { ProjectDirectoryCard } from './ProjectDirectoryCard';

export function ProjectDirectory() {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProjectCategory>('all');
  const counts = getProjectCategoryCounts();
  const visibleProjects = getProjectsByCategory(selectedCategory);
  const featuredMatchCount = visibleProjects.filter((p) => p.featured).length;
  const activeOption = PROJECT_CATEGORY_OPTIONS.find(
    (opt) => opt.id === selectedCategory
  );

  const summaryText =
    selectedCategory === 'all'
      ? `${visibleProjects.length} additional projects · ${profileData.projects.length} total including featured work`
      : `Showing ${visibleProjects.length} ${activeOption?.label ?? ''} ${visibleProjects.length === 1 ? 'project' : 'projects'}${featuredMatchCount > 0 ? ` (including ${featuredMatchCount} featured)` : ''}`;

  return (
    <div className="v2-directory-wrap">
      <div className="v2-directory-head">
        <div>
          <span className="v2-eyebrow">/ PROJECT DIRECTORY</span>
          <h3 className="v2-subsection-title" style={{ margin: '0.25rem 0 0.35rem' }}>
            Additional Engineering Projects
          </h3>
          <p className="v2-muted" aria-live="polite" data-testid="directory-summary">
            {summaryText}
          </p>
        </div>

        <div
          className="v2-filter-bar"
          role="group"
          aria-label="Filter projects by engineering category"
        >
          {PROJECT_CATEGORY_OPTIONS.map((opt) => {
            const isSelected = selectedCategory === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`v2-filter-btn ${isSelected ? 'is-active' : ''}`.trim()}
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(opt.id)}
              >
                <span>{opt.label}</span>
                <span className="v2-filter-count">{counts[opt.id]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="v2-projects-grid">
        {visibleProjects.map((project) => (
          <ProjectDirectoryCard
            key={project.slug}
            project={project}
            showFeaturedBadge={selectedCategory !== 'all' && project.featured}
          />
        ))}
      </div>
    </div>
  );
}

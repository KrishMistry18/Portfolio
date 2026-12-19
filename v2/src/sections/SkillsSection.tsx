import { useState } from 'react';
import { getSkillCatalogCategories, profileData } from '../data/profile';
import type { SkillClassification } from '../types/profile';
import { SkillCategoryCard } from '../components/skills/SkillCategoryCard';
import { SectionHeader } from '../components/ui/SectionHeader';

export function SkillsSection() {
  const categories = getSkillCatalogCategories(profileData);
  const [filter, setFilter] = useState<'all' | SkillClassification>('all');

  const allItems = categories.flatMap((c) => c.items);
  const verifiedCount = allItems.filter((i) => i.classification === 'verified').length;
  const foundationalCount = allItems.filter(
    (i) => i.classification === 'foundational'
  ).length;

  return (
    <section id="skills" aria-labelledby="skills-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="skills-heading"
          eyebrow="/ TECHNICAL TOOLKIT"
          title="Engineering Stack & Verified Capabilities"
          subtitle="Eight engineering domains distinguishing technologies proven across shipped projects and internships from coursework and foundational tooling."
        />

        <div className="v2-skills-controls">
          <div
            className="v2-filter-bar"
            role="group"
            aria-label="Filter toolkit by evidence tier"
          >
            <button
              type="button"
              className={`v2-filter-btn ${filter === 'all' ? 'is-active' : ''}`}
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              <span>All Domains</span>
              <span className="v2-filter-count">{categories.length}</span>
            </button>
            <button
              type="button"
              className={`v2-filter-btn ${filter === 'verified' ? 'is-active' : ''}`}
              aria-pressed={filter === 'verified'}
              onClick={() => setFilter('verified')}
            >
              <span>Project &amp; Internship Verified</span>
              <span className="v2-filter-count">{verifiedCount}</span>
            </button>
            <button
              type="button"
              className={`v2-filter-btn ${filter === 'foundational' ? 'is-active' : ''}`}
              aria-pressed={filter === 'foundational'}
              onClick={() => setFilter('foundational')}
            >
              <span>Coursework &amp; Foundational</span>
              <span className="v2-filter-count">{foundationalCount}</span>
            </button>
          </div>

          <p className="v2-skills-legend">
            <span>
              <strong>Solid chips:</strong> Project or internship-verified
            </span>
            <span>·</span>
            <span>
              <strong>Dashed chips:</strong> Foundational / résumé-supported
            </span>
            <span>·</span>
            <span>
              <strong>(In Dev):</strong> Prototype in active development
            </span>
          </p>
        </div>

        <div className="v2-cards-grid">
          {categories.map((category) => (
            <SkillCategoryCard
              key={category.id}
              category={category}
              classificationFilter={filter}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

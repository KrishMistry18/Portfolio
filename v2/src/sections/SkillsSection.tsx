import { getSkillCatalogCategories, profileData } from '../data/profile';
import type { SkillCatalogItem } from '../types/profile';
import { SkillCategoryCard, type SkillDomainGroup } from '../components/skills/SkillCategoryCard';
import { SectionHeader } from '../components/ui/SectionHeader';

function pickItems(
  byCat: Map<string, SkillCatalogItem[]>,
  picks: readonly { catId: string; names?: readonly string[]; onlyTechnology?: boolean }[]
): SkillCatalogItem[] {
  const out: SkillCatalogItem[] = [];
  const seen = new Set<string>();
  for (const pick of picks) {
    const list = byCat.get(pick.catId) ?? [];
    for (const item of list) {
      if (pick.onlyTechnology && item.kind !== 'technology') continue;
      if (pick.names && !pick.names.includes(item.name)) continue;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export function getSimplifiedSkillGroups(): SkillDomainGroup[] {
  const categories = getSkillCatalogCategories(profileData);
  const byCat = new Map(categories.map((c) => [c.id, c.items]));

  const groups: SkillDomainGroup[] = [
    {
      id: 'programming-languages',
      title: 'Programming Languages',
      accent: 'blue',
      items: pickItems(byCat, [{ catId: 'programming-languages' }]),
    },
    {
      id: 'frontend',
      title: 'Frontend',
      accent: 'sky',
      items: pickItems(byCat, [
        { catId: 'frontend-engineering' },
        { catId: 'interactive-graphics-realtime', names: ['Three.js', 'Leaflet', 'Recharts'] },
      ]),
    },
    {
      id: 'backend',
      title: 'Backend',
      accent: 'emerald',
      items: pickItems(byCat, [
        { catId: 'backend-api-development' },
        { catId: 'interactive-graphics-realtime', names: ['WebRTC', 'Socket.IO'] },
      ]),
    },
    {
      id: 'ai-ml',
      title: 'AI & Machine Learning',
      accent: 'violet',
      items: pickItems(byCat, [{ catId: 'ai-ml-cv', onlyTechnology: true }]),
    },
    {
      id: 'databases',
      title: 'Databases',
      accent: 'amber',
      items: pickItems(byCat, [{ catId: 'databases-data-eng' }]),
    },
    {
      id: 'mobile',
      title: 'Mobile Development',
      accent: 'cyan',
      items: pickItems(byCat, [
        { catId: 'mobile-development', onlyTechnology: true },
        { catId: 'ai-ml-cv', names: ['On-Device Inference'] },
      ]),
    },
    {
      id: 'tools-platforms',
      title: 'Tools & Platforms',
      accent: 'slate',
      items: pickItems(byCat, [
        { catId: 'developer-tools-deployment' },
        { catId: 'interactive-graphics-realtime', names: ['WebGL', 'Web Workers'] },
      ]),
    },
  ];
  return groups.filter((g) => g.items.length > 0);
}

export function SkillsSection() {
  const groups = getSimplifiedSkillGroups();

  return (
    <section id="skills" aria-labelledby="skills-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="skills-heading"
          eyebrow="/ TECHNICAL SKILLS"
          title="Technical Skills"
          subtitle="Core languages, frameworks, ML tooling, and platforms I build with."
        />

        <div className="v2-skills-bento">
          {groups.map((group) => (
            <SkillCategoryCard key={group.id} group={group} />
          ))}
        </div>
      </div>
    </section>
  );
}

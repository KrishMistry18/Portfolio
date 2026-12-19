import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';

export function SkillsSection() {
  const domains = Object.entries(profileData.skills);

  return (
    <section id="skills" aria-labelledby="skills-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="skills-heading"
          eyebrow="/ TECHNICAL TOOLKIT · PENDING P5 REDESIGN"
          title={`Core Skills & Systems Stack (${domains.length} Domains)`}
          subtitle="Taxonomy sourced from canonical profile data; interactive toolkit presentation scheduled for Phase P5."
        />

        <div className="v2-cards-grid">
          {domains.map(([domain, skills]) => (
            <Card key={domain}>
              <div className="v2-card-top">
                <h3 className="v2-card-title">{domain}</h3>
                <Badge tone="neutral">{skills.length}</Badge>
              </div>
              <div className="v2-tag-row">
                {skills.map((skill) => (
                  <Badge key={skill} tone="primary">
                    {skill}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { profileData } from '../data/profile';
import { useReveal } from '../hooks/useReveal';

export function AboutSection() {
  const { about, education, profile } = profileData;
  const { ref, revealed } = useReveal<HTMLDivElement>();

  return (
    <section id="about" aria-labelledby="about-heading" className="v2-section">
      <div
        ref={ref}
        className={revealed ? 'v2-container v2-reveal v2-revealed' : 'v2-container v2-reveal'}
      >
        <SectionHeader
          headingId="about-heading"
          eyebrow="/ ABOUT"
          title="Engineering Depth & Human-Centered Focus"
          subtitle="Combining machine learning, full-stack systems architecture, and technical community leadership from Mumbai."
        />

        <div className="v2-about-lead">
          <div className="v2-about-prose">
            <p>{about.editorialIntro}</p>
            <p className="v2-muted" style={{ marginTop: '0.85rem' }}>
              Across internships, hackathons, and independent builds, my focus stays on clear
              architecture, reliable data contracts, and practical systems that hold up beyond demos.
            </p>
          </div>

          <aside className="v2-about-edu-callout" aria-label="Education summary">
            <div className="v2-card-top">
              <span className="v2-eyebrow" style={{ margin: 0 }}>
                ACADEMIC CREDENTIAL
              </span>
              <Badge tone="success">
                {education.startYear}–{education.graduationYear}
              </Badge>
            </div>
            <h3 className="v2-card-title">{education.degree}</h3>
            <p className="v2-card-sub">{education.institution}</p>
            <p className="v2-about-cgpa">
              <span>CGPA</span>
              <strong>
                {education.cgpa}/{education.cgpaScale}
              </strong>
            </p>
            <p className="v2-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              Based in {profile.location}
            </p>
          </aside>
        </div>

        <div className="v2-bento-grid">
          {about.pillars.map((pillar, index) => (
            <Card
              key={pillar.id}
              elevated={index === 0 || index === 3}
              className="v2-bento-card"
            >
              <div className="v2-card-top">
                <span className="v2-eyebrow" style={{ margin: 0 }}>
                  {pillar.eyebrow}
                </span>
                <span className="v2-bento-index" aria-hidden="true">
                  0{index + 1}
                </span>
              </div>
              <h3 className="v2-card-title">{pillar.title}</h3>
              <p className="v2-muted" style={{ margin: 0 }}>
                {pillar.summary}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

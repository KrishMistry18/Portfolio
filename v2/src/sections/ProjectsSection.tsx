import { FlagshipShowcase } from '../components/projects/FlagshipShowcase';
import { ProjectDirectory } from '../components/projects/ProjectDirectory';
import { SectionHeader } from '../components/ui/SectionHeader';
import { getFeaturedProjects, profileData } from '../data/profile';

interface ProjectsSectionProps {
  invalidSlug?: string | null;
  onDismissInvalidRoute?: () => void;
}

export function ProjectsSection({
  invalidSlug,
  onDismissInvalidRoute,
}: ProjectsSectionProps) {
  const featuredProjects = getFeaturedProjects();

  return (
    <section id="work" aria-labelledby="work-heading" className="v2-section">
      <div className="v2-container">
        {invalidSlug ? (
          <div className="v2-route-alert" role="status">
            <p style={{ margin: 0 }}>
              Project case study <code>{invalidSlug}</code> was not found. Showing
              the complete portfolio catalog ({profileData.projects.length} projects).
            </p>
            {onDismissInvalidRoute ? (
              <button
                type="button"
                className="v2-btn v2-btn-secondary"
                onClick={onDismissInvalidRoute}
              >
                Dismiss
              </button>
            ) : null}
          </div>
        ) : null}

        <SectionHeader
          headingId="work-heading"
          eyebrow="/ WORK"
          title="Featured Projects"
          subtitle="Selected AI systems, full-stack platforms, and mobile products — open any project for full architecture and engineering notes."
        />

        <FlagshipShowcase projects={featuredProjects} />

        <ProjectDirectory />
      </div>
    </section>
  );
}

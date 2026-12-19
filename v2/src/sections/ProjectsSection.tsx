import { FlagshipShowcase } from '../components/projects/FlagshipShowcase';
import { ProjectDirectory } from '../components/projects/ProjectDirectory';
import { SectionHeader } from '../components/ui/SectionHeader';
import {
  getCompletedProjectCount,
  getFeaturedProjects,
  getInDevelopmentProjectCount,
  profileData,
} from '../data/profile';

interface ProjectsSectionProps {
  invalidSlug?: string | null;
  onDismissInvalidRoute?: () => void;
}

export function ProjectsSection({
  invalidSlug,
  onDismissInvalidRoute,
}: ProjectsSectionProps) {
  const featuredProjects = getFeaturedProjects();
  const completedCount = getCompletedProjectCount();
  const inDevCount = getInDevelopmentProjectCount();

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
          eyebrow="/ WORK & TECHNICAL CASE STUDIES"
          title={`Featured Systems & Engineering Work (${completedCount} Completed, ${inDevCount} In Development)`}
          subtitle="Flagship builds ranked by systems depth, genuine runtime verification, and architectural trade-offs."
        />

        <FlagshipShowcase projects={featuredProjects} />

        <ProjectDirectory />
      </div>
    </section>
  );
}

import { AppShell } from '../components/layout/AppShell';
import { profileData } from '../data/profile';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';
import { useTheme } from '../hooks/useTheme';
import { CredentialsSummary } from '../sections/CredentialsSummary';
import { ExperienceFoundation } from '../sections/ExperienceFoundation';
import { HeroFoundation } from '../sections/HeroFoundation';
import { InteractiveLabBoundary } from '../sections/InteractiveLabBoundary';
import { ProjectsFoundation } from '../sections/ProjectsFoundation';

export function App() {
  useDocumentMetadata();
  const { theme, toggleTheme } = useTheme();

  return (
    <AppShell
      profile={profileData.profile}
      contact={profileData.contact}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      <HeroFoundation />
      <ExperienceFoundation />
      <ProjectsFoundation />
      <InteractiveLabBoundary />
      <CredentialsSummary />
    </AppShell>
  );
}

import { AppShell } from '../components/layout/AppShell';
import { profileData } from '../data/profile';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';
import { useTheme } from '../hooks/useTheme';
import { AboutSection } from '../sections/AboutSection';
import { ActivityBoundary } from '../sections/ActivityBoundary';
import { ContactSection } from '../sections/ContactSection';
import { CredentialsSummary } from '../sections/CredentialsSummary';
import { CurrentFocusSection } from '../sections/CurrentFocusSection';
import { ExperienceFoundation } from '../sections/ExperienceFoundation';
import { HeroSection } from '../sections/HeroSection';
import { InteractiveLabSection } from '../sections/InteractiveLabSection';
import { JourneyTimeline } from '../sections/JourneyTimeline';
import { LeadershipSection } from '../sections/LeadershipSection';
import { ProjectsFoundation } from '../sections/ProjectsFoundation';
import { SkillsSection } from '../sections/SkillsSection';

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
      <HeroSection />
      <AboutSection />
      <CurrentFocusSection />
      <JourneyTimeline />
      <ProjectsFoundation />
      <ExperienceFoundation />
      <SkillsSection />
      <InteractiveLabSection />
      <LeadershipSection />
      <CredentialsSummary />
      <ActivityBoundary />
      <ContactSection />
    </AppShell>
  );
}

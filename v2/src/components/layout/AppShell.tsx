import React from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { ContactInfo, ProfileIdentity } from '../../types/profile';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { SkipLink } from './SkipLink';

interface AppShellProps {
  profile: ProfileIdentity;
  contact: ContactInfo;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export function AppShell({
  profile,
  contact,
  theme,
  onToggleTheme,
  children,
}: AppShellProps) {
  return (
    <div className="v2-app" data-theme={theme}>
      <SkipLink />
      <Navbar
        brand={profile.brand}
        email={contact.email}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />
      <main id="main-content" tabIndex={-1} className="v2-main">
        {children}
      </main>
      <Footer profile={profile} contact={contact} />
    </div>
  );
}

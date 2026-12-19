import React, { useEffect, useRef, useState } from 'react';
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
  forceActiveId?: string;
  children: React.ReactNode;
}

export function AppShell({
  profile,
  contact,
  theme,
  onToggleTheme,
  forceActiveId,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const footerWrapperRef = useRef<HTMLDivElement | null>(null);

  // Prevent background interaction when the mobile modal drawer is open
  useEffect(() => {
    const mainEl = mainRef.current;
    const footerEl = footerWrapperRef.current;
    if (!mainEl || !footerEl) return;

    if (mobileOpen) {
      mainEl.setAttribute('inert', '');
      mainEl.setAttribute('aria-hidden', 'true');
      footerEl.setAttribute('inert', '');
      footerEl.setAttribute('aria-hidden', 'true');
    } else {
      mainEl.removeAttribute('inert');
      mainEl.removeAttribute('aria-hidden');
      footerEl.removeAttribute('inert');
      footerEl.removeAttribute('aria-hidden');
    }
  }, [mobileOpen]);

  return (
    <div className="v2-app" data-theme={theme}>
      <SkipLink />
      <Navbar
        brand={profile.brand}
        theme={theme}
        onToggleTheme={onToggleTheme}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
        forceActiveId={forceActiveId}
      />
      <main id="main-content" ref={mainRef} tabIndex={-1} className="v2-main">
        {children}
      </main>
      <div ref={footerWrapperRef}>
        <Footer profile={profile} contact={contact} />
      </div>
    </div>
  );
}

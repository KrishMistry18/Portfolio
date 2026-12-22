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
  routeDismissKey?: number;
  modalOpen?: boolean;
  modalOverlay?: React.ReactNode;
  floatingOverlay?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  profile,
  contact,
  theme,
  onToggleTheme,
  forceActiveId,
  routeDismissKey = 0,
  modalOpen = false,
  modalOverlay,
  floatingOverlay,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (routeDismissKey > 0) setMobileOpen(false);
  }, [routeDismissKey]);
  const headerWrapRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const footerWrapperRef = useRef<HTMLDivElement | null>(null);

  // Prevent background interaction and body scroll when mobile drawer or modal overlay is open
  useEffect(() => {
    const mainEl = mainRef.current;
    const footerEl = footerWrapperRef.current;
    const headerEl = headerWrapRef.current;
    if (!mainEl || !footerEl) return;

    const locked = mobileOpen || modalOpen;
    if (locked) {
      mainEl.setAttribute('inert', '');
      mainEl.setAttribute('aria-hidden', 'true');
      footerEl.setAttribute('inert', '');
      footerEl.setAttribute('aria-hidden', 'true');
      if (headerEl && modalOpen) {
        headerEl.setAttribute('inert', '');
        headerEl.setAttribute('aria-hidden', 'true');
      }
    } else {
      mainEl.removeAttribute('inert');
      mainEl.removeAttribute('aria-hidden');
      footerEl.removeAttribute('inert');
      footerEl.removeAttribute('aria-hidden');
      headerEl?.removeAttribute('inert');
      headerEl?.removeAttribute('aria-hidden');
    }
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen, modalOpen]);

  return (
    <div className="v2-app" data-theme={theme} suppressHydrationWarning>
      <div ref={headerWrapRef}>
        <SkipLink />
        <Navbar
          brand={profile.brand}
          theme={theme}
          onToggleTheme={onToggleTheme}
          mobileOpen={mobileOpen}
          onMobileOpenChange={setMobileOpen}
          forceActiveId={forceActiveId}
        />
      </div>
      <main id="main-content" ref={mainRef} tabIndex={-1} className="v2-main">
        {children}
      </main>
      <div ref={footerWrapperRef}>
        <Footer
          profile={profile}
          contact={contact}
          homeHref={forceActiveId ? '/#home' : '#home'}
        />
      </div>
      {floatingOverlay}
      {modalOverlay}
    </div>
  );
}

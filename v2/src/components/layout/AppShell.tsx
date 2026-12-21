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
  modalOpen = false,
  modalOverlay,
  floatingOverlay,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerWrapRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const footerWrapperRef = useRef<HTMLDivElement | null>(null);

  // Prevent background interaction when mobile drawer OR certificate modal is open
  useEffect(() => {
    const headerEl = headerWrapRef.current;
    const mainEl = mainRef.current;
    const footerEl = footerWrapperRef.current;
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
  }, [mobileOpen, modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [modalOpen]);

  return (
    <div className="v2-app" data-theme={theme}>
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
        <Footer profile={profile} contact={contact} />
      </div>
      {floatingOverlay}
      {modalOverlay}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { ThemeToggle } from '../ui/ThemeToggle';

export interface NavItem {
  id: string;
  label: string;
}

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'lab', label: 'Lab' },
];

const MORE_NAV_ITEMS: readonly NavItem[] = [
  { id: 'skills', label: 'Skills' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'trophy-room', label: 'Trophy Room' },
  { id: 'activity', label: 'Activity' },
];

const ALL_TRACKED_IDS = [
  'home',
  'about',
  'engineering-focus',
  'journey',
  'work',
  'experience',
  'leadership',
  'skills',
  'lab',
  'trophy-room',
  'activity',
  'contact',
] as const;

interface NavbarProps {
  brand: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  forceActiveId?: string;
}

export function Navbar({
  brand,
  theme,
  onToggleTheme,
  mobileOpen,
  onMobileOpenChange,
  forceActiveId,
}: NavbarProps) {
  const scrolledId = useScrollSpy(ALL_TRACKED_IDS, 150, Boolean(forceActiveId));
  const activeId = forceActiveId ?? scrolledId;
  const [moreOpen, setMoreOpen] = useState(false);

  const moreWrapRef = useRef<HTMLLIElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreItemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const isAboutFamilyActive =
    activeId === 'about' || activeId === 'engineering-focus' || activeId === 'journey';
  const isMoreFamilyActive = MORE_NAV_ITEMS.some((item) => item.id === activeId);

  // Close More dropdown on outside click or Escape
  useEffect(() => {
    if (!moreOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (moreWrapRef.current && !moreWrapRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMoreOpen(false);
        moreBtnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  // Manage mobile modal drawer focus trap, Escape dismissal, and scroll lock
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerCloseBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onMobileOpenChange(false);
        menuBtnRef.current?.focus();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onMobileOpenChange]);

  const handleMoreTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setMoreOpen(true);
      window.requestAnimationFrame(() => moreItemRefs.current[0]?.focus());
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setMoreOpen(true);
      window.requestAnimationFrame(() =>
        moreItemRefs.current[MORE_NAV_ITEMS.length - 1]?.focus()
      );
    }
  };

  const handleMoreItemKeyDown = (
    event: React.KeyboardEvent<HTMLAnchorElement>,
    index: number
  ) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moreItemRefs.current[(index + 1) % MORE_NAV_ITEMS.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moreItemRefs.current[
        (index - 1 + MORE_NAV_ITEMS.length) % MORE_NAV_ITEMS.length
      ]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      moreItemRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      moreItemRefs.current[MORE_NAV_ITEMS.length - 1]?.focus();
    }
  };

  const checkNavActive = (id: string) => {
    if (id === 'about') return isAboutFamilyActive;
    return activeId === id;
  };

  return (
    <>
      <header className="v2-header">
        <div className="v2-container v2-nav-inner">
        <a href="#home" className="v2-brand">
          <span className="v2-brand-mark" aria-hidden="true">
            &gt;_
          </span>
          <span>{brand}</span>
        </a>

        <nav aria-label="Primary navigation" className="v2-nav-desktop">
          <ul className="v2-nav-list">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive = checkNavActive(item.id);
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    className={isActive ? 'v2-nav-link is-active' : 'v2-nav-link'}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
            <li ref={moreWrapRef} className="v2-more-wrap">
              <button
                ref={moreBtnRef}
                type="button"
                className={
                  isMoreFamilyActive || moreOpen
                    ? 'v2-nav-link v2-more-btn is-active'
                    : 'v2-nav-link v2-more-btn'
                }
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-controls="v2-more-menu"
                onClick={() => setMoreOpen((prev) => !prev)}
                onKeyDown={handleMoreTriggerKeyDown}
              >
                <span>More</span>
                <span aria-hidden="true" className="v2-caret">
                  {moreOpen ? '▴' : '▾'}
                </span>
              </button>

              {moreOpen ? (
                <div
                  id="v2-more-menu"
                  role="menu"
                  aria-label="Additional portfolio sections"
                  className="v2-more-menu"
                >
                  {MORE_NAV_ITEMS.map((item, idx) => (
                    <a
                      key={item.id}
                      ref={(el) => {
                        moreItemRefs.current[idx] = el;
                      }}
                      role="menuitem"
                      href={`#${item.id}`}
                      aria-current={activeId === item.id ? 'location' : undefined}
                      className={
                        activeId === item.id
                          ? 'v2-more-item is-active'
                          : 'v2-more-item'
                      }
                      onClick={() => setMoreOpen(false)}
                      onKeyDown={(e) => handleMoreItemKeyDown(e, idx)}
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              ) : null}
            </li>
          </ul>
        </nav>

        <div className="v2-nav-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <a href="#contact" className="v2-btn v2-btn-primary v2-hire-cta">
            Contact
          </a>
          <button
            ref={menuBtnRef}
            type="button"
            className="v2-btn v2-btn-secondary v2-menu-btn"
            aria-expanded={mobileOpen}
            aria-controls="v2-mobile-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => onMobileOpenChange(!mobileOpen)}
          >
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
    </header>

    {mobileOpen ? (
        <div
          className="v2-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onMobileOpenChange(false);
              menuBtnRef.current?.focus();
            }
          }}
        >
          <div
            ref={drawerRef}
            id="v2-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="v2-mobile-drawer"
          >
            <div className="v2-drawer-head">
              <span className="v2-brand">{brand}</span>
              <button
                ref={drawerCloseBtnRef}
                type="button"
                className="v2-btn v2-btn-secondary"
                aria-label="Close navigation menu"
                onClick={() => {
                  onMobileOpenChange(false);
                  menuBtnRef.current?.focus();
                }}
              >
                Close ✕
              </button>
            </div>

            <nav aria-label="Mobile section navigation">
              <p className="v2-drawer-group-label">Primary</p>
              <ul className="v2-mobile-nav-list">
                {PRIMARY_NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={checkNavActive(item.id) ? 'location' : undefined}
                      className={
                        checkNavActive(item.id)
                          ? 'v2-mobile-nav-link is-active'
                          : 'v2-mobile-nav-link'
                      }
                      onClick={() => onMobileOpenChange(false)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>

              <p className="v2-drawer-group-label">More</p>
              <ul className="v2-mobile-nav-list">
                {MORE_NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={activeId === item.id ? 'location' : undefined}
                      className={
                        activeId === item.id
                          ? 'v2-mobile-nav-link is-active'
                          : 'v2-mobile-nav-link'
                      }
                      onClick={() => onMobileOpenChange(false)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="#contact"
                    aria-current={activeId === 'contact' ? 'location' : undefined}
                    className={
                      activeId === 'contact'
                        ? 'v2-mobile-nav-link is-active'
                        : 'v2-mobile-nav-link'
                    }
                    onClick={() => onMobileOpenChange(false)}
                  >
                    Contact
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}

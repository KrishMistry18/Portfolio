import React from 'react';

export type BadgeTone = 'neutral' | 'primary' | 'secondary' | 'success';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'v2-badge v2-badge-neutral',
  primary: 'v2-badge v2-badge-primary',
  secondary: 'v2-badge v2-badge-secondary',
  success: 'v2-badge v2-badge-success',
};

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return <span className={`${TONE_CLASS[tone]} ${className}`.trim()}>{children}</span>;
}

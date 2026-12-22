import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  elevated?: boolean;
  className?: string;
}

export function Card({
  children,
  elevated = false,
  className = '',
  ...rest
}: CardProps) {
  return (
    <article
      className={`v2-card ${elevated ? 'v2-card-elevated' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </article>
  );
}

export function ExpandToggleButton({
  expanded,
  controlsId,
  label,
  testId,
  onToggle,
}: {
  expanded: boolean;
  controlsId: string;
  label: string;
  testId?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="v2-btn v2-btn-secondary v2-dir-details-btn"
      aria-expanded={expanded}
      aria-controls={controlsId}
      data-testid={testId}
      onClick={onToggle}
    >
      <span>{label}</span>
      <span
        className={expanded ? 'v2-exp-chevron is-expanded' : 'v2-exp-chevron'}
        aria-hidden="true"
      >
        ▾
      </span>
    </button>
  );
}

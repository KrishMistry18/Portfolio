import React from 'react';

interface CardProps {
  children: React.ReactNode;
  elevated?: boolean;
  className?: string;
}

export function Card({ children, elevated = false, className = '' }: CardProps) {
  return (
    <article
      className={`v2-card ${elevated ? 'v2-card-elevated' : ''} ${className}`.trim()}
    >
      {children}
    </article>
  );
}

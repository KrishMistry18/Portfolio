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

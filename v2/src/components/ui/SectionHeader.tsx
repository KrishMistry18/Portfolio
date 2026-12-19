interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  headingId?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  headingId,
}: SectionHeaderProps) {
  return (
    <div className="v2-section-head">
      <p className="v2-eyebrow">{eyebrow}</p>
      <h2 id={headingId} className="v2-section-title">
        {title}
      </h2>
      {subtitle ? <p className="v2-section-sub">{subtitle}</p> : null}
    </div>
  );
}

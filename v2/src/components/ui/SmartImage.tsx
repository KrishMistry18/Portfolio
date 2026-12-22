import { useState } from 'react';
import { resolvePublicAsset } from '../../utils/format';

interface SmartImageProps {
  src: string;
  optimizedSrc?: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function SmartImage({
  src,
  optimizedSrc,
  srcSet,
  sizes,
  alt,
  className = '',
  width,
  height,
  loading = 'lazy',
  fetchPriority,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`v2-img-fallback ${className}`.trim()} role="img" aria-label={alt}>
        <span>{alt}</span>
      </div>
    );
  }

  const webpSource = srcSet || (optimizedSrc ? resolvePublicAsset(optimizedSrc) : undefined);

  return (
    <picture>
      {webpSource ? (
        <source srcSet={webpSource} sizes={sizes} type="image/webp" />
      ) : null}
      <img
        src={resolvePublicAsset(src)}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        className={className}
        onError={() => setFailed(true)}
      />
    </picture>
  );
}

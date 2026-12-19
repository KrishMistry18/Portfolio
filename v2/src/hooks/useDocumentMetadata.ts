import { useEffect } from 'react';
import { buildSeoMetadata, profileData } from '../data/profile';

export function useDocumentMetadata() {
  useEffect(() => {
    const seo = buildSeoMetadata(profileData);
    document.title = seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', seo.description);
    }
  }, []);
}

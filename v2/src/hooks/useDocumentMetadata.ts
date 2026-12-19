import { useEffect } from 'react';
import { buildSeoMetadata, profileData } from '../data/profile';
import type { ProjectEntry } from '../types/profile';

export function useDocumentMetadata(activeProject?: ProjectEntry) {
  useEffect(() => {
    const seo = buildSeoMetadata(profileData, activeProject);
    document.title = seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', seo.description);
    }
  }, [activeProject]);
}

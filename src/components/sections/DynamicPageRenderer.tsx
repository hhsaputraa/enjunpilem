import React from 'react';
import { PageKey } from '@/types/cms';
import { usePageSections } from '@/hooks/usePageSections';
import { ContinueWatchingRow } from '@/components/ContinueWatchingRow';
import { DynamicSectionRenderer } from './DynamicSectionRenderer';

interface DynamicPageRendererProps {
  pageKey: PageKey;
  showContinueWatching?: boolean;
}

export const DynamicPageRenderer: React.FC<DynamicPageRendererProps> = ({
  pageKey,
  showContinueWatching = false,
}) => {
  const { sections, isLoading } = usePageSections(pageKey, { platform: 'desktop' });

  if (isLoading && sections.length === 0) {
    return (
      <div className="space-y-12">
        <div className="h-[500px] sm:h-[60vh] lg:h-[70vh] w-full rounded-3xl bg-muted/50 animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 w-64 rounded-lg bg-muted/50 animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-xl bg-muted/50 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const heroSections = sections.filter((s) => s.layout_type === 'hero');
  const bodySections = sections.filter((s) => s.layout_type !== 'hero');

  return (
    <div>
      {heroSections.map((hero) => (
        <DynamicSectionRenderer key={hero.id} section={hero} eager />
      ))}

      <div className="space-y-4 sm:space-y-6">
        {showContinueWatching && <ContinueWatchingRow />}

        {bodySections.map((section, idx) => (
          <DynamicSectionRenderer
            key={section.id}
            section={section}
            eager={idx < 2}
          />
        ))}
      </div>
    </div>
  );
};

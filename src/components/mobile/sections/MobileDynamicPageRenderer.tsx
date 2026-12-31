import React from 'react';
import { PageKey } from '@/types/cms';
import { usePageSections } from '@/hooks/usePageSections';
import { ContinueWatchingRow } from '@/components/ContinueWatchingRow';
import { HeroSkeleton, CarouselRowSkeleton } from '@/components/mobile/Skeletons';
import { MobileDynamicSectionRenderer } from './MobileDynamicSectionRenderer';

interface MobileDynamicPageRendererProps {
  pageKey: PageKey;
  showContinueWatching?: boolean;
}

export const MobileDynamicPageRenderer: React.FC<MobileDynamicPageRendererProps> = ({
  pageKey,
  showContinueWatching = false,
}) => {
  const { sections, isLoading } = usePageSections(pageKey, { platform: 'mobile' });

  if (isLoading && sections.length === 0) {
    return (
      <div className="space-y-6">
        <section className="px-4">
          <div className="relative w-full h-[400px] rounded-2xl overflow-hidden bg-muted">
            <HeroSkeleton />
          </div>
        </section>
        <CarouselRowSkeleton />
        <CarouselRowSkeleton />
      </div>
    );
  }

  const heroSections = sections.filter((s) => s.layout_type === 'hero');
  const bodySections = sections.filter((s) => s.layout_type !== 'hero');

  return (
    <div className="space-y-6">
      {heroSections.map((hero) => (
        <MobileDynamicSectionRenderer key={hero.id} section={hero} eager />
      ))}

      {showContinueWatching && (
        <section className="px-4">
          <ContinueWatchingRow />
        </section>
      )}

      {bodySections.map((section, idx) => (
        <MobileDynamicSectionRenderer
          key={section.id}
          section={section}
          eager={idx < 2}
        />
      ))}
    </div>
  );
};

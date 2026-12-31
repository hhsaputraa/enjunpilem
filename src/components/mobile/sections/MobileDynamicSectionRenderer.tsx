import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageSection } from '@/types/cms';
import { resolveSectionItems, ResolvedMediaItem } from '@/services/sectionResolver';
import { transformTMDBData } from '@/hooks/useMobileApi';
import { useMobileWatchlist } from '@/hooks/useMobileWatchlist';
import { CarouselItem, CarouselRow } from '@/components/mobile/CarouselRow';
import { HeroSlider } from '@/components/mobile/HeroSlider';
import { HeroSkeleton } from '@/components/mobile/Skeletons';
import { getSafeMediaType } from '@/lib/cmsIcons';
import { MobileRankedTop10Row } from './MobileRankedTop10Row';
import { MobileBackdropRow } from './MobileBackdropRow';
import { MobileFeaturedSpotlight } from './MobileFeaturedSpotlight';
import { MobileBentoShowcase } from './MobileBentoShowcase';
import { MobileQuickChips } from './MobileQuickChips';

interface MobileDynamicSectionRendererProps {
  section: PageSection;
  eager?: boolean;
}

export const MobileDynamicSectionRenderer: React.FC<MobileDynamicSectionRendererProps> = ({
  section,
  eager = false,
}) => {
  const navigate = useNavigate();
  const { toggleWatchlist } = useMobileWatchlist();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(
    eager || section.layout_type === 'hero' || section.layout_type === 'quick_chips'
  );

  useEffect(() => {
    if (isVisible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px' }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    return () => observer.disconnect();
  }, [isVisible]);

  const needsFetch = section.layout_type !== 'quick_chips';

  const { data, isLoading } = useQuery({
    queryKey: [
      'cms-section-items',
      section.id,
      section.source_type,
      JSON.stringify(section.source_config),
      section.page_section_items?.length ?? 0,
    ],
    queryFn: () => resolveSectionItems(section, 1, { applyLimit: true }),
    enabled: needsFetch && isVisible,
    staleTime: 10 * 60 * 1000,
  });

  const items = data?.items || [];
  const loadingState = !isVisible || isLoading;

  // Dynamic LCP preload for first hero slide on mobile
  useEffect(() => {
    if (section.layout_type !== 'hero' || items.length === 0) return;
    const formatted = transformTMDBData(items.slice(0, 1));
    const firstBackdrop = formatted[0]?.backdrop;
    if (!firstBackdrop) return;
    const existing = document.querySelector(`link[href="${firstBackdrop}"][rel="preload"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = firstBackdrop;
      link.setAttribute('fetchpriority', 'high');
      document.head.appendChild(link);
    }
  }, [section.layout_type, items]);

  const handleResolvedClick = (item: ResolvedMediaItem) => {
    const mediaType = getSafeMediaType(item);
    navigate(`/${mediaType}/${item.id}`);
  };

  const handleCarouselClick = (item: CarouselItem) => {
    navigate(`/${item.type || 'movie'}/${item.id}`);
  };

  const handleWatchlistToggle = (id: string) => {
    const formatted = transformTMDBData(items);
    const found = formatted.find((x) => x.id === id);
    if (found) {
      toggleWatchlist({
        id: found.id,
        title: found.title,
        poster: found.poster,
        type: found.type || 'movie',
      });
    }
  };

  const handleViewAll = section.show_view_all
    ? () => navigate(`/detail-list-collection?section=${encodeURIComponent(section.slug)}`)
    : undefined;

  if (section.layout_type === 'quick_chips') {
    return (
      <MobileQuickChips
        title={section.title}
        accentColor={section.accent_color}
        chips={section.source_config?.chips || []}
      />
    );
  }

  if (section.layout_type === 'hero') {
    const heroItems = transformTMDBData(items.slice(0, 5));
    return (
      <section className="px-4">
        <div className="relative w-full h-[400px] rounded-2xl overflow-hidden bg-gradient-to-br from-gray-900 to-gray-800">
          {loadingState ? (
            <HeroSkeleton />
          ) : heroItems.length > 0 ? (
            <HeroSlider
              items={heroItems}
              onItemClick={handleCarouselClick}
              onWatchlistToggle={handleWatchlistToggle}
            />
          ) : (
            <HeroSkeleton />
          )}
        </div>
      </section>
    );
  }

  if (!loadingState && items.length === 0) {
    return null;
  }

  return (
    <div ref={sectionRef}>
      {section.layout_type === 'ranked_top10' && (
        <MobileRankedTop10Row
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          onViewAll={handleViewAll}
          onItemClick={handleResolvedClick}
        />
      )}

      {section.layout_type === 'backdrop_row' && (
        <MobileBackdropRow
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          onViewAll={handleViewAll}
          onItemClick={handleResolvedClick}
        />
      )}

      {section.layout_type === 'featured_spotlight' && (
        <MobileFeaturedSpotlight
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          onItemClick={handleResolvedClick}
        />
      )}

      {section.layout_type === 'bento_showcase' && (
        <MobileBentoShowcase
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          onViewAll={handleViewAll}
          onItemClick={handleResolvedClick}
        />
      )}

      {section.layout_type === 'poster_row' && (
        <CarouselRow
          title={section.title}
          items={transformTMDBData(items.slice(0, section.source_config?.max_items || 12))}
          isLoading={loadingState}
          showViewAll={Boolean(handleViewAll)}
          onViewAll={handleViewAll}
          onItemClick={handleCarouselClick}
          onWatchlistToggle={handleWatchlistToggle}
        />
      )}
    </div>
  );
};

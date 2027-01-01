import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageSection } from '@/types/cms';
import { resolveSectionItems, ResolvedMediaItem } from '@/services/sectionResolver';
import { MovieCard } from '@/components/MovieCard';
import { HeroSection } from '@/components/HeroSection';
import { getSafeMediaType, getSafeTitle } from '@/lib/cmsIcons';
import { SectionHeader } from './SectionHeader';
import { RankedTop10Row } from './RankedTop10Row';
import { BackdropCarouselRow } from './BackdropCarouselRow';
import { FeaturedSpotlightSection } from './FeaturedSpotlightSection';
import { BentoShowcaseSection } from './BentoShowcaseSection';
import { QuickChipsSection } from './QuickChipsSection';

interface DynamicSectionRendererProps {
  section: PageSection;
  eager?: boolean;
}

const HeroSkeleton = () => (
  <div className="w-full h-full rounded-3xl bg-muted/50 animate-pulse ring-1 ring-white/5" />
);

const PosterRowDesktop: React.FC<{
  section: PageSection;
  items: ResolvedMediaItem[];
  isLoading: boolean;
  viewAllPath?: string;
}> = ({ section, items, isLoading, viewAllPath }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollByAmount = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: dir === 'right' ? 720 : -720,
      behavior: 'smooth',
    });
  };

  return (
    <section
      className="mb-12 relative z-0"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 360px' }}
    >
      <SectionHeader
        title={section.title}
        subtitle={section.subtitle}
        badgeText={section.badge_text}
        icon={section.icon}
        accentColor={section.accent_color}
        viewAllPath={viewAllPath}
      />

      <div className="w-full relative group/row">
        <button
          type="button"
          onClick={() => scrollByAmount('left')}
          aria-label={`Scroll ${section.title} ke kiri`}
          className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/90 border border-border/70 shadow-md text-foreground opacity-0 group-hover/row:opacity-100 hover:bg-foreground hover:text-background transition-all"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollByAmount('right')}
          aria-label={`Scroll ${section.title} ke kanan`}
          className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/90 border border-border/70 shadow-md text-foreground opacity-0 group-hover/row:opacity-100 hover:bg-foreground hover:text-background transition-all"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={scrollRef}
          className="flex space-x-4 pb-6 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory px-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-[180px] sm:w-[220px] flex-shrink-0 snap-start">
                <div className="aspect-[2/3] w-full rounded-xl bg-muted/50 animate-pulse border border-white/5" />
              </div>
            ))
          ) : (
            <>
              {items.slice(0, section.source_config?.max_items || 12).map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="w-[180px] sm:w-[220px] flex-shrink-0 snap-start"
                >
                  <MovieCard
                    id={Number(item.id)}
                    title={getSafeTitle(item)}
                    posterPath={item.poster_path || ''}
                    overview={item.overview || ''}
                    mediaType={getSafeMediaType(item)}
                    voteAverage={item.vote_average}
                    releaseDate={item.release_date || item.first_air_date}
                  />
                </div>
              ))}

              {viewAllPath && items.length > 0 && (
                <div className="w-[180px] sm:w-[220px] flex-shrink-0 snap-start">
                  <Link
                    to={viewAllPath}
                    className="group aspect-[2/3] w-full flex flex-col items-center justify-center gap-3 rounded-xl border-dashed border-2 border-muted hover:border-primary/50 bg-transparent hover:bg-accent/5 transition-all duration-300"
                    aria-label={`Lihat semua dari ${section.title}`}
                  >
                    <div className="p-3 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                      <ChevronRight className="h-6 w-6 text-primary" />
                    </div>
                    <span className="font-semibold text-muted-foreground group-hover:text-primary transition-colors">
                      Show More
                    </span>
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export const DynamicSectionRenderer: React.FC<DynamicSectionRendererProps> = ({
  section,
  eager = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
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
      { rootMargin: '450px' }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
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

  if (section.layout_type === 'quick_chips') {
    return (
      <QuickChipsSection
        title={section.title}
        subtitle={section.subtitle}
        accentColor={section.accent_color}
        chips={section.source_config?.chips || []}
      />
    );
  }

  const items = data?.items || [];
  const loadingState = !isVisible || isLoading;
  const viewAllPath = section.show_view_all
    ? `/detail-list-collection?section=${encodeURIComponent(section.slug)}`
    : undefined;

  if (section.layout_type === 'hero') {
    return (
      <div className="h-[480px] sm:h-[62vh] lg:h-[72vh] min-h-[480px] max-h-[680px] mb-14 w-full">
        {loadingState ? (
          <HeroSkeleton />
        ) : items.length > 0 ? (
          <HeroSection trending={items} badgeText={section.badge_text} />
        ) : (
          <HeroSkeleton />
        )}
      </div>
    );
  }

  // Hide completely if done loading and empty (e.g. unconfigured TMDB list slug)
  if (!loadingState && items.length === 0) {
    return null;
  }

  return (
    <div ref={containerRef}>
      {section.layout_type === 'ranked_top10' && (
        <RankedTop10Row
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          viewAllPath={viewAllPath}
        />
      )}

      {section.layout_type === 'backdrop_row' && (
        <BackdropCarouselRow
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          viewAllPath={viewAllPath}
        />
      )}

      {section.layout_type === 'featured_spotlight' && (
        <FeaturedSpotlightSection
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
        />
      )}

      {section.layout_type === 'bento_showcase' && (
        <BentoShowcaseSection
          title={section.title}
          subtitle={section.subtitle}
          badgeText={section.badge_text}
          icon={section.icon}
          accentColor={section.accent_color}
          items={items}
          isLoading={loadingState}
          viewAllPath={viewAllPath}
        />
      )}

      {section.layout_type === 'poster_row' && (
        <PosterRowDesktop
          section={section}
          items={items}
          isLoading={loadingState}
          viewAllPath={viewAllPath}
        />
      )}
    </div>
  );
};

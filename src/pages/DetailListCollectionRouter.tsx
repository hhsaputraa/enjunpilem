import { useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import DetailListCollection from '@/pages/DetailListCollection';
import { getCollectionById } from '@/config/collections';
import {
  discoverMedia,
  getCollectionBySlug,
  getNowPlayingMovies,
  getPopularTVShows,
  getTopRatedMovies,
  getTrending,
} from '@/services/tmdb';
import { useSectionBySlug } from '@/hooks/usePageSections';
import { resolveSectionItems } from '@/services/sectionResolver';
import { DiscoverParams } from '@/types/cms';
import { PageLoading } from '@/components/mobile/Skeletons';
import { Button } from '@/components/ui/button';

const DetailListCollectionRouter = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const sectionSlug = searchParams.get('section');
  const discoverRaw = searchParams.get('discover');
  const discoverTitle = searchParams.get('title') || 'Jelajahi Katalog';
  const queryKey = searchParams.get('queryKey') || 'letterbox250';

  const { data: cmsSection, isLoading: sectionLoading } = useSectionBySlug(sectionSlug);

  const parsedDiscover = useMemo<DiscoverParams | null>(() => {
    if (!discoverRaw) return null;
    try {
      const obj = JSON.parse(discoverRaw) as DiscoverParams;
      if (obj && (obj.media_type === 'movie' || obj.media_type === 'tv')) {
        return obj;
      }
      return null;
    } catch {
      return null;
    }
  }, [discoverRaw]);

  // 1. Dynamic CMS Section (?section=<slug>)
  if (sectionSlug) {
    if (sectionLoading) {
      return <PageLoading message="Memuat koleksi..." />;
    }

    if (!cmsSection) {
      return (
        <div className="min-h-screen p-6 bg-background flex items-center justify-center">
          <div className="text-center space-y-3">
            <h2 className="text-2xl font-bold">Section tidak ditemukan</h2>
            <p className="text-muted-foreground">
              Section &quot;{sectionSlug}&quot; belum dikonfigurasi atau sudah dihapus.
            </p>
            <Button onClick={() => navigate(-1)}>Kembali</Button>
          </div>
        </div>
      );
    }

    return (
      <DetailListCollection
        title={cmsSection.title}
        subtitle={cmsSection.subtitle}
        queryKey={`cms-section-${cmsSection.slug}`}
        queryFn={(page: number) => resolveSectionItems(cmsSection, page, { applyLimit: false })}
        collectionId={cmsSection.slug}
      />
    );
  }

  // 2. Quick Chip Dynamic Discover (?discover=<json>&title=<label>)
  if (parsedDiscover) {
    return (
      <DetailListCollection
        title={discoverTitle}
        subtitle={
          parsedDiscover.media_type === 'tv'
            ? 'Katalog serial TV terkurasi berdasarkan filter kategori'
            : 'Katalog film terkurasi berdasarkan filter kategori'
        }
        queryKey={`discover-${discoverRaw}`}
        queryFn={(page: number) => discoverMedia(parsedDiscover, page)}
        collectionId={discoverTitle}
      />
    );
  }

  // 3. Legacy hardcoded TMDB categories (backward compatibility)
  if (queryKey === 'trending') {
    return (
      <DetailListCollection
        title="Film Sedang Tren"
        queryKey="trending"
        queryFn={getTrending}
        collectionId="trending"
      />
    );
  }
  if (queryKey === 'new') {
    return (
      <DetailListCollection
        title="Rilis Terbaru"
        queryKey="new"
        queryFn={getNowPlayingMovies}
        collectionId="new"
      />
    );
  }
  if (queryKey === 'top-rated') {
    return (
      <DetailListCollection
        title="Top Rated"
        queryKey="top-rated"
        queryFn={getTopRatedMovies}
        collectionId="top-rated"
      />
    );
  }
  if (queryKey === 'recommended') {
    return (
      <DetailListCollection
        title="Rekomendasi"
        queryKey="recommended"
        queryFn={getPopularTVShows}
        collectionId="recommended"
      />
    );
  }

  // 4. Legacy config/collections.ts
  const collection = getCollectionById(queryKey);

  if (!collection) {
    return (
      <div className="min-h-screen p-6 bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <h2 className="text-2xl font-bold">Collection not found</h2>
          <p className="text-muted-foreground">
            Collection &quot;{queryKey}&quot; is not configured
          </p>
          <Button onClick={() => navigate(-1)}>Kembali</Button>
        </div>
      </div>
    );
  }

  const queryFn = collection.queryFn
    ? async (page: number) => {
        const res = await collection.queryFn!(page);
        if (Array.isArray(res)) {
          return { items: res, totalPages: 1 };
        }
        return res;
      }
    : (page: number) => getCollectionBySlug(collection.slug, page);

  return (
    <DetailListCollection
      title={collection.title}
      subtitle={collection.description}
      queryKey={queryKey}
      queryFn={queryFn}
      collectionId={queryKey}
    />
  );
};

export default DetailListCollectionRouter;

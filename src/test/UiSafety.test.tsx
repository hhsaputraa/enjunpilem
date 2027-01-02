import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MovieCard } from '@/components/MovieCard';
import { PosterCard } from '@/components/mobile/PosterCard';
import { BottomNav } from '@/components/mobile/BottomNav';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/mobile/Toast';
import { HeroSection } from '@/components/HeroSection';
import { RankedTop10Row } from '@/components/sections/RankedTop10Row';
import { BackdropCarouselRow } from '@/components/sections/BackdropCarouselRow';
import { FeaturedSpotlightSection } from '@/components/sections/FeaturedSpotlightSection';
import { BentoShowcaseSection } from '@/components/sections/BentoShowcaseSection';
import { MobileRankedTop10Row } from '@/components/mobile/sections/MobileRankedTop10Row';
import { MobileBackdropRow } from '@/components/mobile/sections/MobileBackdropRow';
import { MobileFeaturedSpotlight } from '@/components/mobile/sections/MobileFeaturedSpotlight';
import { MobileBentoShowcase } from '@/components/mobile/sections/MobileBentoShowcase';
import { MobileCategorySwitcher } from '@/components/mobile/MobileCategorySwitcher';
import { ContentDataTable } from '@/components/admin/ContentDataTable';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { DEFAULT_PAGE_SECTIONS } from '@/config/defaultPageSections';
import DetailListCollection from '@/pages/DetailListCollection';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { SharedCollectionCard } from '@/components/shared/SharedCollectionCard';
import { SharedCollectionActions } from '@/components/shared/SharedCollectionActions';
import { SharedPosterMosaic } from '@/components/shared/SharedPosterMosaic';
import { DirectorCredit } from '@/components/DirectorCredit';
import { ServerSelector } from '@/components/ServerSelector';
import { ImdbButton } from '@/components/ImdbButton';
import { buildImdbUrl, extractImdbId } from '@/utils/imdb';
import { preconnectStreamingServer } from '@/utils/prefetchWatch';
import { MobileVideoPlayer } from '@/components/mobile/MobileVideoPlayer';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { enrichSharedCollection } from '@/services/sharedCollections';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <ToastProvider>
      <BrowserRouter>{children}</BrowserRouter>
    </ToastProvider>
  </QueryClientProvider>
);

const NULL_SAFE_ITEMS: ResolvedMediaItem[] = [
  {
    id: 501,
    title: 'Edge Case Film',
    poster_path: null,
    backdrop_path: null,
    overview: undefined,
    vote_average: undefined,
    release_date: undefined,
    media_type: 'movie',
  },
  {
    id: 502,
    name: 'Edge Case Series',
    poster_path: '/poster2.jpg',
    backdrop_path: '/backdrop2.jpg',
    overview: 'Series description',
    vote_average: 8.7,
    first_air_date: '2024-02-01',
    media_type: 'tv',
  },
];

describe('🛡️ UI Safety & Anti-Crash Smoke Tests', () => {
  test('MovieCard renders correctly with valid props', () => {
    render(
      <TestWrapper>
        <MovieCard
          id={101}
          title="Inception"
          posterPath="/poster.jpg"
          overview="A thief who steals corporate secrets through the use of dream-sharing technology..."
          mediaType="movie"
          voteAverage={8.8}
          releaseDate="2010-07-16"
        />
      </TestWrapper>
    );

    expect(screen.getByText('Inception')).toBeInTheDocument();
  });

  test('MovieCard handles null poster & voteAverage gracefully without crashing', () => {
    render(
      <TestWrapper>
        <MovieCard
          id={102}
          title="Movie With Null Data"
          posterPath=""
          overview=""
          mediaType="movie"
          voteAverage={0}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Movie With Null Data')).toBeInTheDocument();
  });

  test('PosterCard (Mobile) renders safely with missing optional fields', () => {
    render(
      <TestWrapper>
        <PosterCard
          id="201"
          title="Mobile Film Test"
          poster=""
          type="movie"
        />
      </TestWrapper>
    );

    expect(screen.getByText('Mobile Film Test')).toBeInTheDocument();
  });

  test('BottomNav renders safe navigation items', () => {
    render(
      <TestWrapper>
        <BottomNav />
      </TestWrapper>
    );

    expect(screen.getByText('Beranda')).toBeInTheDocument();
    expect(screen.getByText('Jelajahi')).toBeInTheDocument();
    expect(screen.getByText('Cari')).toBeInTheDocument();
  });

  test('Desktop dynamic layout variants render safely with null/missing fields', () => {
    render(
      <TestWrapper>
        <HeroSection trending={NULL_SAFE_ITEMS} badgeText="TRENDING" />
        <RankedTop10Row title="Top 10 Test" items={NULL_SAFE_ITEMS} isLoading={false} />
        <BackdropCarouselRow title="Backdrop Test" items={NULL_SAFE_ITEMS} isLoading={false} />
        <FeaturedSpotlightSection title="Spotlight Test" items={NULL_SAFE_ITEMS} isLoading={false} />
        <BentoShowcaseSection title="Bento Test" items={NULL_SAFE_ITEMS} isLoading={false} />
      </TestWrapper>
    );

    expect(screen.getByText('Top 10 Test')).toBeInTheDocument();
    expect(screen.getByText('Backdrop Test')).toBeInTheDocument();
    expect(screen.getByText('Bento Test')).toBeInTheDocument();
  });

  test('Mobile dynamic layout variants & category switcher render safely with null/missing fields', () => {
    const noop = () => {};
    render(
      <TestWrapper>
        <MobileCategorySwitcher active="home" />
        <MobileRankedTop10Row title="Mobile Top 10" items={NULL_SAFE_ITEMS} isLoading={false} onItemClick={noop} />
        <MobileBackdropRow title="Mobile Backdrop" items={NULL_SAFE_ITEMS} isLoading={false} onItemClick={noop} />
        <MobileFeaturedSpotlight title="Mobile Spotlight" items={NULL_SAFE_ITEMS} isLoading={false} onItemClick={noop} />
        <MobileBentoShowcase title="Mobile Bento" items={NULL_SAFE_ITEMS} isLoading={false} onItemClick={noop} />
      </TestWrapper>
    );

    expect(screen.getByRole('button', { name: 'Semua' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Film' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Serial TV' })).toBeInTheDocument();
    expect(screen.getByText('Mobile Top 10')).toBeInTheDocument();
    expect(screen.getByText('Mobile Backdrop')).toBeInTheDocument();
    expect(screen.getByText('Mobile Bento')).toBeInTheDocument();
  });

  test('Admin CMS Sidebar & ContentDataTable render safely', () => {
    const noop = () => {};
    render(
      <TestWrapper>
        <AdminSidebar
          activeView="overview"
          onSelectView={noop}
          onOpenTemplates={noop}
          counts={{ all: 34, home: 11, movies: 12, tv: 11 }}
          dbConnected
          canMutate
          userEmail="admin@enjunpilem.id"
        />
        <ContentDataTable
          sections={DEFAULT_PAGE_SECTIONS.home.slice(0, 3)}
          totalCount={11}
          showPageColumn
          canReorder={false}
          statusFilter="all"
          onStatusFilterChange={noop}
          onReorder={noop}
          onToggleActive={noop}
          onEdit={noop}
          onPreview={noop}
          onDuplicate={noop}
          onDelete={noop}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Manajemen Konten Section')).toBeInTheDocument();
    expect(screen.getByText('Top 10 Minggu Ini')).toBeInTheDocument();
  });

  test('DetailListCollection renders safely, switches to editorial list view, and filters items', async () => {
    const mockQueryFn = async () => ({
      items: NULL_SAFE_ITEMS,
      totalPages: 2,
    });

    render(
      <TestWrapper>
        <DetailListCollection
          title="Kurasi Spesial"
          subtitle="Kumpulan film & serial pilihan"
          queryKey="test-detail-list"
          collectionId="test-detail-list"
          queryFn={mockQueryFn}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Kurasi Spesial')).toBeInTheDocument();
    expect(await screen.findByText('Edge Case Film')).toBeInTheDocument();
    expect(screen.getByText('Edge Case Series')).toBeInTheDocument();

    // Switch to real List View
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan List' }));
    expect(screen.getByText('Series description')).toBeInTheDocument();

    // Filter by keyword
    const searchInput = screen.getByPlaceholderText('Filter judul atau tahun...');
    fireEvent.change(searchInput, { target: { value: 'Series' } });
    expect(screen.getByText('Edge Case Series')).toBeInTheDocument();
    expect(screen.queryByText('Edge Case Film')).not.toBeInTheDocument();

    // Jump-to-Page validation rejects numbers exceeding totalPages (2)
    const jumpInput = screen.getByLabelText('Loncat ke halaman');
    fireEvent.change(jumpInput, { target: { value: '99' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Maksimal halaman 2');
    fireEvent.submit(jumpInput.closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('Halaman maksimal 2');

    // Valid page number clears error and submits cleanly on Enter
    fireEvent.change(jumpInput, { target: { value: '2' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.submit(jumpInput.closest('form')!);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('ErrorBoundary catches runtime errors and shows fallback UI instead of White Screen', () => {
    const ProblematicComponent = () => {
      throw new Error('Test Runtime Failure');
    };

    // Suppress console.error in test log during intentional throw
    const originalError = console.error;
    console.error = () => {};

    render(
      <ErrorBoundary>
        <ProblematicComponent />
      </ErrorBoundary>
    );

    console.error = originalError;

    expect(screen.getByText(/Oops, Terjadi Kesalahan!/i)).toBeInTheDocument();
  });

  test('SharedCollectionCard renders safely across grid, list, and mobile variants with null fields', () => {
    const selected: string[] = [];
    const curators: string[] = [];
    const copied: string[] = [];

    const edgeCollection = enrichSharedCollection({
      id: 'shared-edge-1',
      name: 'Koleksi Sci-Fi Pilihan',
      description: null,
      user_id: null,
      created_at: '2026-12-28T10:00:00.000Z',
      profiles: null,
      collection_items: [
        {
          id: 'item-1',
          media_id: 157336,
          media_type: 'movie',
          title: 'Interstellar',
          name: null,
          poster_path: null,
          vote_average: 8.6,
          release_date: '2014-11-05',
          first_air_date: null,
          sort_order: 0,
        },
      ],
    });

    render(
      <TestWrapper>
        <div>
          <SharedCollectionCard
            collection={edgeCollection}
            matchedItemTitle="Interstellar"
            variant="grid"
            onSelect={(c) => selected.push(c.id)}
            onCuratorClick={(name) => curators.push(name)}
            onCopyLink={(c) => copied.push(c.id)}
          />
          <SharedCollectionCard
            collection={edgeCollection}
            variant="list"
            onSelect={(c) => selected.push(c.id)}
            onCuratorClick={(name) => curators.push(name)}
            onCopyLink={(c) => copied.push(c.id)}
          />
          <SharedCollectionCard
            collection={edgeCollection}
            variant="mobile"
            onSelect={(c) => selected.push(c.id)}
            onCuratorClick={(name) => curators.push(name)}
            onCopyLink={(c) => copied.push(c.id)}
          />
        </div>
      </TestWrapper>
    );

    expect(screen.getAllByText('Koleksi Sci-Fi Pilihan')).toHaveLength(3);
    expect(screen.getAllByText('@Pengguna')).toHaveLength(3);
    expect(screen.getByText('Berisi: Interstellar')).toBeInTheDocument();

    // Clicking curator button filters curator without opening collection
    fireEvent.click(screen.getAllByText('@Pengguna')[0]);
    expect(curators).toEqual(['Pengguna']);
    expect(selected).toEqual([]);

    // Clicking copy-link button invokes onCopyLink without opening collection
    fireEvent.click(screen.getAllByLabelText('Salin link Koleksi Sci-Fi Pilihan')[0]);
    expect(copied).toEqual(['shared-edge-1']);
    expect(selected).toEqual([]);
  });

  test('SharedCollectionActions renders share & duplicate controls and hides duplicate for owners', () => {
    let copyCount = 0;
    let duplicateCount = 0;

    const { rerender } = render(
      <TestWrapper>
        <SharedCollectionActions
          collectionName="Koleksi Uji"
          isOwner={false}
          onCopyLink={() => {
            copyCount += 1;
          }}
          onDuplicate={() => {
            duplicateCount += 1;
          }}
        />
      </TestWrapper>
    );

    fireEvent.click(screen.getByText('Bagikan Link'));
    fireEvent.click(screen.getByText('Salin ke Koleksiku'));
    expect(copyCount).toBe(1);
    expect(duplicateCount).toBe(1);

    rerender(
      <TestWrapper>
        <SharedCollectionActions
          collectionName="Koleksi Uji"
          isOwner={true}
          onCopyLink={() => {}}
          onDuplicate={() => {}}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Bagikan Link')).toBeInTheDocument();
    expect(screen.queryByText('Salin ke Koleksiku')).not.toBeInTheDocument();
  });

  test('SharedPosterMosaic selects adaptive TMDB image sizes and eager priority loading', () => {
    const { container, rerender } = render(
      <TestWrapper>
        <SharedPosterMosaic
          posters={['/p1.jpg', '/p2.jpg', '/p3.jpg', '/p4.jpg']}
          totalCount={6}
          title="Empat Poster"
          priority
        />
      </TestWrapper>
    );

    const gridImgs = Array.from(container.querySelectorAll('img'));
    expect(gridImgs).toHaveLength(4);
    expect(gridImgs[0].getAttribute('src')).toContain('/w185/p1.jpg');
    expect(gridImgs[0].getAttribute('loading')).toBe('eager');

    rerender(
      <TestWrapper>
        <SharedPosterMosaic
          posters={['/p1.jpg', '/p2.jpg']}
          totalCount={2}
          title="Compact List"
          compact
        />
      </TestWrapper>
    );

    const compactImgs = Array.from(container.querySelectorAll('img'));
    expect(compactImgs[0].getAttribute('src')).toContain('/w92/p1.jpg');
    expect(compactImgs[0].getAttribute('loading')).toBe('lazy');

    rerender(
      <TestWrapper>
        <SharedPosterMosaic posters={['/only.jpg']} totalCount={1} title="Satu Poster" />
      </TestWrapper>
    );

    const singleImgs = Array.from(container.querySelectorAll('img'));
    expect(singleImgs[0].getAttribute('src')).toContain('/w300/only.jpg');
  });

  test('SharedCollectionCard CuratorAvatar falls back to initial on image error', () => {
    const withAvatar = enrichSharedCollection({
      id: 'avatar-fallback-1',
      name: 'Koleksi Avatar Test',
      description: null,
      user_id: 'user-99',
      created_at: '2026-12-28T10:00:00.000Z',
      profiles: { username: 'budi', avatar_url: '/broken-avatar.png' },
      collection_items: [
        {
          media_type: 'movie',
          title: 'Dune',
          name: null,
          poster_path: '/dune.jpg',
          vote_average: 8.2,
          sort_order: 0,
        },
      ],
    });

    render(
      <TestWrapper>
        <SharedCollectionCard
          collection={withAvatar}
          variant="grid"
          onSelect={() => {}}
          onCopyLink={() => {}}
        />
      </TestWrapper>
    );

    const avatarImg = screen.getByAltText('budi');
    fireEvent.error(avatarImg);
    expect(screen.queryByAltText('budi')).not.toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
  });

  test('RankedTop10Row and MobileRankedTop10Row lock poster width so rank #10 stays uniform', () => {
    const tenItems: ResolvedMediaItem[] = Array.from({ length: 10 }, (_, idx) => ({
      id: 1000 + idx,
      title: `Top Item ${idx + 1}`,
      poster_path: `/poster-${idx + 1}.jpg`,
      backdrop_path: null,
      overview: 'Overview',
      vote_average: 8.0,
      release_date: '2025-01-01',
      media_type: 'movie',
    }));

    const { container } = render(
      <TestWrapper>
        <div>
          <RankedTop10Row title="Desktop Top 10" items={tenItems} isLoading={false} />
          <MobileRankedTop10Row
            title="Mobile Top 10"
            items={tenItems}
            isLoading={false}
            onItemClick={() => {}}
          />
        </div>
      </TestWrapper>
    );

    const desktopPosters = container.querySelectorAll('a .aspect-\\[2\\/3\\]');
    expect(desktopPosters).toHaveLength(10);
    desktopPosters.forEach((poster) => {
      expect(poster.className).toContain('w-[160px]');
      expect(poster.className).toContain('shrink-0');
    });

    const mobilePosters = container.querySelectorAll('button .aspect-\\[2\\/3\\]');
    expect(mobilePosters).toHaveLength(10);
    mobilePosters.forEach((poster) => {
      expect(poster.className).toContain('w-[114px]');
      expect(poster.className).toContain('shrink-0');
    });

    const rank10Spans = Array.from(container.querySelectorAll('span')).filter(
      (el) => el.textContent === '10'
    );
    expect(rank10Spans).toHaveLength(2);
    rank10Spans.forEach((el) => {
      expect(el.className).toContain('tracking-[-0.11em]');
      expect(el.className).not.toContain('tabular-nums');
    });
  });

  test('HeroSection frames backdrop faces, avoids descender clipping, and clears nav arrows', () => {
    const heroItem: ResolvedMediaItem[] = [
      {
        id: 2026,
        title: 'Digger',
        poster_path: '/digger-poster.jpg',
        backdrop_path: '/digger-backdrop.jpg',
        overview: 'Hero overview test',
        vote_average: 7.4,
        release_date: '2026-01-01',
        media_type: 'movie',
      },
    ];

    const { container } = render(
      <TestWrapper>
        <HeroSection trending={heroItem} />
      </TestWrapper>
    );

    const backdropImg = container.querySelector('img[src*="digger-backdrop.jpg"]');
    expect(backdropImg?.className).toContain('object-[50%_20%]');

    const heading = screen.getByRole('heading', { name: 'Digger' });
    expect(heading.className).toContain('sm:text-5xl/[1.2]');
    expect(heading.className).toContain('lg:text-[56px]/[1.2]');
    expect(heading.className).toContain('pb-1.5');
    expect(heading.className).not.toContain('sm:text-5xl ');

    const contentWrapper = heading.closest('div.relative.h-full');
    expect(contentWrapper?.className).toContain('lg:px-20');
  });

  test('DirectorCredit renders clickable links for single/co-directors and null when empty', () => {
    const { container, rerender } = render(
      <TestWrapper>
        <DirectorCredit directors={[]} />
      </TestWrapper>
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <TestWrapper>
        <DirectorCredit
          directors={[
            { id: 19271, name: 'Anthony Russo' },
            { id: 19272, name: 'Joe Russo' },
          ]}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Sutradara:')).toBeInTheDocument();
    const link1 = screen.getByRole('link', { name: 'Anthony Russo' });
    const link2 = screen.getByRole('link', { name: 'Joe Russo' });
    expect(link1.getAttribute('href')).toBe(
      '/search?director=19271&directorName=Anthony%20Russo'
    );
    expect(link2.getAttribute('href')).toBe(
      '/search?director=19272&directorName=Joe%20Russo'
    );
  });

  test('ServerSelector renders pill toggle switch and toggles between Server 1 and Server 2', () => {
    const selected: string[] = [];
    const { rerender } = render(
      <TestWrapper>
        <ServerSelector
          currentServer="vidsrc"
          onSelectServer={(srv) => {
            selected.push(srv);
          }}
        />
      </TestWrapper>
    );

    const toggle = screen.getByRole('switch');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(toggle).toHaveTextContent('Server 1');

    fireEvent.click(toggle);
    expect(selected).toEqual(['vidrock']);

    rerender(
      <TestWrapper>
        <ServerSelector
          currentServer="vidrock"
          onSelectServer={(srv) => {
            selected.push(srv);
          }}
        />
      </TestWrapper>
    );

    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveTextContent('Server 2');

    fireEvent.click(toggle);
    expect(selected).toEqual(['vidrock', 'vidsrc']);
  });

  test('extractImdbId and buildImdbUrl safely validate IMDb IDs', () => {
    expect(extractImdbId({ imdb_id: 'tt0468569' })).toBe('tt0468569');
    expect(extractImdbId({ imdb_id: '  tt0133093  ' })).toBe('tt0133093');
    expect(extractImdbId({ imdb_id: null, external_ids: { imdb_id: 'tt0903747' } })).toBe('tt0903747');
    expect(extractImdbId({ imdb_id: '', external_ids: { imdb_id: 'tt0903747' } })).toBeNull();
    expect(extractImdbId({ imdb_id: 'javascript:alert(1)' })).toBeNull();
    expect(extractImdbId({ imdb_id: '12345' })).toBeNull();
    expect(extractImdbId(null)).toBeNull();

    expect(buildImdbUrl('tt0468569')).toBe('https://www.imdb.com/title/tt0468569/');
    expect(buildImdbUrl('  tt0468569  ')).toBe('https://www.imdb.com/title/tt0468569/');
    expect(buildImdbUrl('javascript:alert(1)')).toBeNull();
    expect(buildImdbUrl('')).toBeNull();
    expect(buildImdbUrl(null)).toBeNull();
  });

  test('ImdbButton renders safe external link when valid and null when invalid or missing', () => {
    const { container, rerender } = render(
      <TestWrapper>
        <ImdbButton imdbId={null} title="Film Tanpa IMDb" />
      </TestWrapper>
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <TestWrapper>
        <ImdbButton imdbId="javascript:alert(1)" title="Bad ID" />
      </TestWrapper>
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <TestWrapper>
        <ImdbButton imdbId="tt0468569" title="The Dark Knight" />
      </TestWrapper>
    );
    const link = screen.getByRole('link', { name: /IMDb/i });
    expect(link).toHaveAttribute('href', 'https://www.imdb.com/title/tt0468569/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('preconnectStreamingServer injects idempotent preconnect links', () => {
    document.head
      .querySelectorAll('link[rel="preconnect"][href="https://vidsrc.sh"], link[rel="preconnect"][href="https://vidrock.net"]')
      .forEach((node) => node.remove());

    preconnectStreamingServer('vidsrc');
    preconnectStreamingServer('vidsrc');
    preconnectStreamingServer('vidrock');

    expect(
      document.head.querySelectorAll('link[rel="preconnect"][href="https://vidsrc.sh"]')
    ).toHaveLength(1);
    expect(
      document.head.querySelectorAll('link[rel="preconnect"][href="https://vidrock.net"]')
    ).toHaveLength(1);
  });

  test('MobileVideoPlayer mounts iframe immediately when ready and holds it while waiting', () => {
    const { container, rerender } = render(
      <TestWrapper>
        <MobileVideoPlayer
          movieId="157336"
          movieTitle="Interstellar"
          type="movie"
          ready={false}
        />
      </TestWrapper>
    );

    expect(container.querySelector('iframe')).toBeNull();

    rerender(
      <TestWrapper>
        <MobileVideoPlayer
          movieId="157336"
          movieTitle="Interstellar"
          type="movie"
          ready={true}
        />
      </TestWrapper>
    );

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('title')).toBe('Interstellar');
  });

  test('Footer renders real routes without dead links, lazy-loads logo, and handles scroll-to-top', () => {
    render(
      <TestWrapper>
        <Footer />
      </TestWrapper>
    );

    const expectedRoutes = [
      '/navmovies',
      '/navtvshows',
      '/shared-films',
      '/watchlist',
      '/collections',
      '/favorites',
      '/search',
    ];
    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href'));
    expectedRoutes.forEach((route) => {
      expect(hrefs).toContain(route);
    });

    ['/about', '/contact', '/careers', '/press'].forEach((deadRoute) => {
      expect(hrefs).not.toContain(deadRoute);
    });

    const tmdbLink = screen.getByRole('link', { name: 'TMDB' });
    expect(tmdbLink).toHaveAttribute('target', '_blank');
    expect(tmdbLink).toHaveAttribute('rel', 'noopener noreferrer');

    const logoImg = screen.getByAltText('EnjunPilem Logo');
    expect(logoImg).toHaveAttribute('loading', 'lazy');

    fireEvent.click(screen.getByRole('button', { name: /Kembali ke atas/i }));
  });

  test('Navbar is logo-only, dead-centered, hover-reveal, and auto-hides/reveals on scroll and top hover', async () => {
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });

    render(
      <ThemeProvider>
        <TestWrapper>
          <Navbar />
        </TestWrapper>
      </ThemeProvider>
    );

    const header = screen.getByRole('banner');
    expect(header.className).toContain('translate-y-0');

    // Logo-only brand (no visible text wordmark)
    const brandLink = screen.getByRole('link', { name: 'EnjunPilem' });
    expect(brandLink).toHaveAttribute('href', '/');
    expect(brandLink.textContent).toBe('');

    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    expect(nav.className).toContain('md:left-1/2');
    expect(nav.className).toContain('md:-translate-x-1/2');
    expect(nav.className).not.toContain('bg-muted/60');

    const expectedNav: Array<[string, string]> = [
      ['Home', '/'],
      ['Movies', '/navmovies'],
      ['TV Shows', '/navtvshows'],
      ['Collections', '/collections'],
      ['Shared Films', '/shared-films'],
    ];

    expectedNav.forEach(([name, href]) => {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      const revealSpan = link.querySelector('span.grid');
      expect(revealSpan?.className).toContain('grid-cols-[0fr]');
      expect(revealSpan?.className).toContain('group-hover:grid-cols-[1fr]');
    });

    const homeLink = screen.getByRole('link', { name: 'Home' });
    expect(homeLink).toHaveAttribute('aria-current', 'page');
    expect(homeLink.className).toContain('text-primary');
    expect(homeLink.querySelector('.bottom-1')).toBeNull();

    // Collapsible search starts as icon-only hover-reveal button
    expect(screen.queryByPlaceholderText(/Cari film/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByPlaceholderText(/Cari film/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup pencarian' }));
    expect(screen.queryByPlaceholderText(/Cari film/i)).not.toBeInTheDocument();

    // Blur button so focus engagement guard doesn't block auto-hide simulation
    (document.activeElement as HTMLElement | null)?.blur?.();

    // Scroll down -> hides navbar & mounts top sensor
    Object.defineProperty(window, 'scrollY', { value: 200, writable: true, configurable: true });
    fireEvent.scroll(window);
    await waitFor(() => {
      expect(header.className).toContain('-translate-y-full');
    });

    // Cursor enters top edge sensor -> reveals navbar
    const sensor = screen.getByTestId('navbar-top-sensor');
    fireEvent.mouseEnter(sensor);
    expect(header.className).toContain('translate-y-0');

    // Scroll further down -> hides again
    Object.defineProperty(window, 'scrollY', { value: 320, writable: true, configurable: true });
    fireEvent.scroll(window);
    await waitFor(() => {
      expect(header.className).toContain('-translate-y-full');
    });

    // Slight scroll up -> reveals navbar
    Object.defineProperty(window, 'scrollY', { value: 260, writable: true, configurable: true });
    fireEvent.scroll(window);
    await waitFor(() => {
      expect(header.className).toContain('translate-y-0');
    });

    // Reset scrollY
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
  });
});

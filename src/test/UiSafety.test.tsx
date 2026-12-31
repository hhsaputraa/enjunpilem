import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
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
});

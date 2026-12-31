import { usePerformance } from '@/hooks/usePerformance';
import { DynamicPageRenderer } from '@/components/sections/DynamicPageRenderer';

const NavTVShows = () => {
  usePerformance('NavTVShows Page');

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20">
      <main className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <DynamicPageRenderer pageKey="tv" />
      </main>
    </div>
  );
};

export default NavTVShows;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeLayout } from '../MobileLayout';
import { MobileCategorySwitcher } from '../MobileCategorySwitcher';
import { MobileDynamicPageRenderer } from '../sections/MobileDynamicPageRenderer';
import { Button } from '@/components/ui/button';
import { Bookmark, Compass } from 'lucide-react';

export const MobileHome: React.FC = () => {
  const navigate = useNavigate();

  return (
    <HomeLayout>
      <div className="space-y-6 pb-6 w-full">
        {/* Quick switcher: Semua | Film | Serial TV */}
        <MobileCategorySwitcher active="home" />

        {/* Dynamic CMS sections + Continue Watching */}
        <MobileDynamicPageRenderer pageKey="home" showContinueWatching />

        {/* Quick Actions */}
        <section className="px-4 pt-4 border-t border-white/5 mt-8 min-h-[90px]">
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => navigate('/explore')}
              className="h-14 flex flex-col gap-1 bg-gradient-to-br from-teal-500/10 to-cyan-500/5 border-primary/20 hover:bg-primary/10"
            >
              <Compass className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium">Jelajahi</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/watchlist')}
              className="h-14 flex flex-col gap-1 bg-gradient-to-br from-blue-500/5 to-cyan-500/5 border-blue-500/20 hover:bg-blue-500/10"
            >
              <Bookmark className="w-5 h-5 text-blue-400" />
              <span className="text-sm font-medium">Watchlist</span>
            </Button>
          </div>
        </section>
      </div>
    </HomeLayout>
  );
};

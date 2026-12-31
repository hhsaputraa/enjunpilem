import React from 'react';
import { HomeLayout } from '../MobileLayout';
import { MobileCategorySwitcher } from '../MobileCategorySwitcher';
import { MobileDynamicPageRenderer } from '../sections/MobileDynamicPageRenderer';

export const MobileTVShows: React.FC = () => {
  return (
    <HomeLayout>
      <div className="space-y-6 pb-6 w-full">
        <MobileCategorySwitcher active="tv" />
        <MobileDynamicPageRenderer pageKey="tv" />
      </div>
    </HomeLayout>
  );
};

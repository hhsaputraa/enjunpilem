import { describe, expect, test } from 'vitest';
import { extractDiscoverParams, resolveSourceConfig } from '@/services/sectionResolver';
import { DEFAULT_PAGE_SECTIONS, getDefaultSectionBySlug, SECTION_TEMPLATES } from '@/config/defaultPageSections';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { buildDiscoverUrl } from '@/components/sections/QuickChipsSection';
import { slugifySection } from '@/services/cms';

describe('Dynamic CMS Resolver, Helpers & Starter Pack', () => {
  test('DEFAULT_PAGE_SECTIONS covers home, movies, and tv with rich layout variety', () => {
    for (const key of ['home', 'movies', 'tv'] as const) {
      const list = DEFAULT_PAGE_SECTIONS[key];
      expect(list.length).toBeGreaterThanOrEqual(10);
      expect(list.some((s) => s.layout_type === 'hero')).toBe(true);

      const distinctLayouts = new Set(list.map((s) => s.layout_type));
      expect(distinctLayouts.size).toBeGreaterThanOrEqual(4);
    }
  });

  test('getDefaultSectionBySlug finds seeded sections across pages', () => {
    expect(getDefaultSectionBySlug('home-top10-week')?.layout_type).toBe('ranked_top10');
    expect(getDefaultSectionBySlug('movies-a24-spotlight')?.layout_type).toBe('featured_spotlight');
    expect(getDefaultSectionBySlug('tv-hero')?.layout_type).toBe('hero');
    expect(getDefaultSectionBySlug('non-existent-slug')).toBeUndefined();
  });

  test('SECTION_TEMPLATES contains valid one-click templates', () => {
    expect(SECTION_TEMPLATES.length).toBeGreaterThanOrEqual(8);
    for (const tpl of SECTION_TEMPLATES) {
      expect(tpl.data.title.length).toBeGreaterThan(2);
      expect(tpl.data.slugBase.length).toBeGreaterThan(2);
    }
  });

  test('extractDiscoverParams normalizes partial config safely', () => {
    const params = extractDiscoverParams({
      media_type: 'tv',
      with_genres: [16],
      with_original_language: 'ja',
      vote_average_gte: 7.5,
      vote_count_gte: 150,
    });

    expect(params.media_type).toBe('tv');
    expect(params.with_genres).toEqual([16]);
    expect(params.with_original_language).toBe('ja');
    expect(params.sort_by).toBe('popularity.desc');
  });

  test('resolveSourceConfig handles manual_curated items with sorting, limit & null filtering', async () => {
    const res = await resolveSourceConfig(
      'manual_curated',
      { max_items: 2 },
      [
        {
          media_id: 2,
          media_type: 'movie',
          title: 'Second Movie',
          poster_path: '/second.jpg',
          backdrop_path: null,
          overview: null,
          release_date: '2024-05-10',
          vote_average: 8.2,
          custom_tagline: 'Editor choice',
          custom_badge: 'HOT',
          sort_order: 1,
        },
        {
          media_id: 1,
          media_type: 'tv',
          title: 'First Series',
          poster_path: '/first.jpg',
          backdrop_path: '/first-bg.jpg',
          overview: 'Great show',
          release_date: null,
          vote_average: null,
          custom_tagline: null,
          custom_badge: null,
          sort_order: 0,
        },
        {
          media_id: 3,
          media_type: 'movie',
          title: 'No Image Entry',
          poster_path: null,
          backdrop_path: null,
          overview: null,
          release_date: null,
          vote_average: 5,
          custom_tagline: null,
          custom_badge: null,
          sort_order: 2,
        },
      ],
      1,
      { applyLimit: true }
    );

    expect(res.items).toHaveLength(2);
    expect(res.items[0].id).toBe(1);
    expect(res.items[0].media_type).toBe('tv');
    expect(res.items[1].id).toBe(2);
    expect(res.items[1].custom_badge).toBe('HOT');
    expect(res.totalPages).toBe(1);
  });

  test('null-safe helpers never crash on empty or malformed TMDB objects', () => {
    expect(getSafeYear(null)).toBe('');
    expect(getSafeYear({ release_date: '2023-11-01' })).toBe('2023');
    expect(getSafeYear({ first_air_date: '2019-04-14' })).toBe('2019');
    expect(getSafeYear({ release_date: 'invalid' })).toBe('');

    expect(getSafeRating(undefined)).toBe('0.0');
    expect(getSafeRating({ vote_average: 8.456 })).toBe('8.5');
    expect(getSafeTitle({})).toBe('Tanpa Judul');
    expect(getSafeMediaType({ first_air_date: '2022-01-01' })).toBe('tv');
    expect(getSafeMediaType({ release_date: '2022-01-01' })).toBe('movie');
  });

  test('buildDiscoverUrl & slugifySection produce valid URLs', () => {
    expect(slugifySection('Top 10 Drakor & Anime!')).toBe('top-10-drakor-anime');

    const withSlug = buildDiscoverUrl({
      label: 'Horor',
      slug: 'movies-horror-picks',
      params: { media_type: 'movie', with_genres: [27] },
    });
    expect(withSlug).toBe('/detail-list-collection?section=movies-horror-picks');

    const withoutSlug = buildDiscoverUrl({
      label: 'Action',
      params: { media_type: 'movie', with_genres: [28] },
    });
    expect(withoutSlug).toContain('/detail-list-collection?discover=');
    expect(withoutSlug).toContain('title=Action');
  });
});

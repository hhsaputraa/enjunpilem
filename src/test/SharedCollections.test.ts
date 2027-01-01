import { describe, expect, test } from 'vitest';
import {
  buildSharedCollectionUrl,
  computeSharedCollectionsStats,
  enrichSharedCollection,
  filterAndSortSharedCollections,
  formatRelativeSharedDate,
  SharedCollectionRaw,
} from '@/services/sharedCollections';

const SAMPLE_RAW: SharedCollectionRaw[] = [
  {
    id: 'col-1',
    name: 'Sci-Fi Wajib Tonton',
    description: 'Film fiksi ilmiah dengan konsep pikiran.',
    user_id: 'user-1',
    created_at: '2026-12-30T10:00:00.000Z',
    profiles: { username: 'nolanfan', avatar_url: '/avatar-1.png' },
    collection_items: [
      {
        id: 'i-2',
        media_id: 66732,
        media_type: 'tv',
        title: null,
        name: 'Dark',
        poster_path: '/dark.jpg',
        vote_average: 8.4,
        release_date: null,
        first_air_date: '2017-12-01',
        sort_order: 1,
      },
      {
        id: 'i-1',
        media_id: 157336,
        media_type: 'movie',
        title: 'Interstellar',
        name: null,
        poster_path: '/interstellar.jpg',
        vote_average: 8.6,
        release_date: '2014-11-05',
        first_air_date: null,
        sort_order: 0,
      },
    ],
  },
  {
    id: 'col-2',
    name: 'Komedi Santai',
    description: null,
    user_id: 'user-2',
    created_at: '2026-12-20T10:00:00.000Z',
    profiles: null,
    collection_items: [
      {
        id: 'i-3',
        media_id: 120467,
        media_type: 'movie',
        title: 'The Grand Budapest Hotel',
        name: null,
        poster_path: null,
        vote_average: 7.0,
        release_date: '2014-02-26',
        first_air_date: null,
        sort_order: 0,
      },
    ],
  },
];

describe('sharedCollections service helpers', () => {
  test('enrichSharedCollection computes real stats safely with null fields and respects sort_order', () => {
    const first = enrichSharedCollection(SAMPLE_RAW[0]);
    expect(first.ownerName).toBe('nolanfan');
    expect(first.ownerAvatar).toBe('/avatar-1.png');
    expect(first.itemCount).toBe(2);
    expect(first.movieCount).toBe(1);
    expect(first.tvCount).toBe(1);
    expect(first.avgRating).toBe(8.5);
    expect(first.previewTitles).toEqual(['Interstellar', 'Dark']);
    expect(first.previewPosters).toEqual(['/interstellar.jpg', '/dark.jpg']);

    const second = enrichSharedCollection(SAMPLE_RAW[1]);
    expect(second.ownerName).toBe('Pengguna');
    expect(second.ownerAvatar).toBeNull();
    expect(second.avgRating).toBe(7);
    expect(second.previewPosters).toEqual([]);
  });

  test('filterAndSortSharedCollections matches nested film titles and exposes matchedItemTitle', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);
    const results = filterAndSortSharedCollections(enriched, {
      query: 'interstellar',
      filter: 'all',
      sort: 'newest',
    });

    expect(results).toHaveLength(1);
    expect(results[0].collection.id).toBe('col-1');
    expect(results[0].matchedItemTitle).toBe('Interstellar');

    // When query matches collection title directly, matchedItemTitle stays null
    const directResults = filterAndSortSharedCollections(enriched, {
      query: 'sci-fi',
      filter: 'all',
      sort: 'newest',
    });
    expect(directResults).toHaveLength(1);
    expect(directResults[0].matchedItemTitle).toBeNull();
  });

  test('filterAndSortSharedCollections supports @curator search, quick filters, and curator pill', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);

    expect(
      filterAndSortSharedCollections(enriched, { query: '@nolanfan', filter: 'all', sort: 'newest' })
    ).toHaveLength(1);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'tv', sort: 'newest' })
    ).toHaveLength(1);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'top_rated', sort: 'newest' })
    ).toHaveLength(1);

    expect(
      filterAndSortSharedCollections(enriched, {
        query: '',
        filter: 'mine',
        sort: 'newest',
        currentUserId: 'user-2',
      })[0].collection.id
    ).toBe('col-2');

    expect(
      filterAndSortSharedCollections(enriched, {
        query: '',
        filter: 'all',
        sort: 'newest',
        curator: 'nolanfan',
      })
    ).toHaveLength(1);
  });

  test('filterAndSortSharedCollections sorts by items_desc, rating_desc, and title_asc', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'all', sort: 'title_asc' }).map(
        (r) => r.collection.id
      )
    ).toEqual(['col-2', 'col-1']);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'all', sort: 'items_desc' }).map(
        (r) => r.collection.id
      )
    ).toEqual(['col-1', 'col-2']);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'all', sort: 'rating_desc' }).map(
        (r) => r.collection.id
      )
    ).toEqual(['col-1', 'col-2']);
  });

  test('computeSharedCollectionsStats aggregates unique curators and total items', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);
    const stats = computeSharedCollectionsStats(enriched);
    expect(stats).toEqual({ totalCollections: 2, totalItems: 3, totalCurators: 2 });
  });

  test('formatRelativeSharedDate formats Indonesian relative labels safely', () => {
    const now = new Date('2027-01-01T12:00:00.000Z');
    expect(formatRelativeSharedDate('2027-01-01T11:55:00.000Z', now)).toBe('Baru saja');
    expect(formatRelativeSharedDate('2027-01-01T11:30:00.000Z', now)).toBe('30 menit lalu');
    expect(formatRelativeSharedDate('2027-01-01T09:00:00.000Z', now)).toBe('3 jam lalu');
    expect(formatRelativeSharedDate('2026-12-29T12:00:00.000Z', now)).toBe('3 hari lalu');
    expect(formatRelativeSharedDate('2026-12-18T12:00:00.000Z', now)).toBe('2 minggu lalu');
    expect(formatRelativeSharedDate('2026-08-15T12:00:00.000Z', now)).toBe('15 Agu 2026');
    expect(formatRelativeSharedDate('invalid-date', now)).toBe('');
    expect(formatRelativeSharedDate(null, now)).toBe('');
  });

  test('buildSharedCollectionUrl produces canonical deep-link URL', () => {
    expect(buildSharedCollectionUrl('abc-123', 'https://enjunpilem.app')).toBe(
      'https://enjunpilem.app/shared-films?collection=abc-123'
    );
  });

  test('enrichSharedCollection precomputes createdAtMs and searchIndex for lean directory items', () => {
    const lean = enrichSharedCollection({
      id: 'col-lean',
      name: 'Drama Korea Terbaik',
      description: 'Pilihan Rating Tinggi',
      user_id: 'user-3',
      created_at: '2026-12-25T10:00:00.000Z',
      profiles: { username: 'KDramaLover', avatar_url: null },
      collection_items: [
        {
          media_type: 'tv',
          title: null,
          name: 'My Mister',
          poster_path: '/mymister.jpg',
          vote_average: 9.1,
          sort_order: 0,
        },
      ],
    });

    expect(lean.createdAtMs).toBe(Date.parse('2026-12-25T10:00:00.000Z'));
    expect(lean.searchIndex).toEqual({
      nameLower: 'drama korea terbaik',
      descLower: 'pilihan rating tinggi',
      ownerLower: 'kdramalover',
      titlesLower: ['my mister'],
    });
    expect('items' in lean).toBe(false);
  });

  test('formatRelativeSharedDate supports numeric timestamps and handles invalid values safely', () => {
    const now = new Date('2027-01-01T12:00:00.000Z');
    const twoHoursAgoMs = Date.parse('2027-01-01T10:00:00.000Z');
    expect(formatRelativeSharedDate(twoHoursAgoMs, now)).toBe('2 jam lalu');
    expect(formatRelativeSharedDate(0, now)).toBe('');
    expect(formatRelativeSharedDate(Number.NaN, now)).toBe('');
  });
});

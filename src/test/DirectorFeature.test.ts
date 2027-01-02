import { describe, expect, test } from 'vitest';
import {
  buildDirectorSearchUrl,
  extractDirectedMovies,
  extractMovieDirectors,
} from '@/utils/director';

describe('director utils', () => {
  test('extractMovieDirectors returns deduplicated Directors only and ignores other crew roles', () => {
    const directors = extractMovieDirectors({
      crew: [
        { id: 1, name: 'Emma Thomas', job: 'Producer' },
        { id: 525, name: 'Christopher Nolan', job: 'Director', profile_path: '/nolan.jpg' },
        { id: 525, name: 'Christopher Nolan', job: 'Director' },
        { id: 2, name: 'Jonathan Nolan', job: 'Writer' },
        { id: 3, name: 'Some AD', job: 'Assistant Director' },
        { id: 999, name: '   ', job: 'Director' },
      ],
    });

    expect(directors).toEqual([
      { id: 525, name: 'Christopher Nolan', profile_path: '/nolan.jpg' },
    ]);
  });

  test('extractMovieDirectors supports co-directors and null-safe empty input', () => {
    expect(extractMovieDirectors(null)).toEqual([]);
    expect(extractMovieDirectors(undefined)).toEqual([]);
    expect(extractMovieDirectors({})).toEqual([]);

    const coDirectors = extractMovieDirectors({
      crew: [
        { id: 19271, name: 'Anthony Russo', job: 'Director' },
        { id: 19272, name: 'Joe Russo', job: 'Director' },
      ],
    });

    expect(coDirectors.map((d) => d.name)).toEqual(['Anthony Russo', 'Joe Russo']);
  });

  test('extractDirectedMovies filters only Director credits, dedupes, forces movie type, and sorts properly', () => {
    expect(extractDirectedMovies(null)).toEqual([]);
    expect(extractDirectedMovies(undefined)).toEqual([]);

    const movies = extractDirectedMovies([
      {
        id: 100,
        title: 'Produced Only',
        job: 'Producer',
        poster_path: '/p1.jpg',
        popularity: 999,
      },
      {
        id: 200,
        title: 'No Poster Popular',
        job: 'Director',
        poster_path: null,
        popularity: 500,
        vote_average: 8.5,
      },
      {
        id: 157336,
        title: 'Interstellar',
        job: 'Director',
        poster_path: '/interstellar.jpg',
        popularity: 180,
        vote_average: 8.4,
        release_date: '2014-11-05',
      },
      {
        id: 157336,
        title: 'Interstellar Duplicate',
        job: 'Director',
        poster_path: '/interstellar.jpg',
        popularity: 180,
      },
      {
        id: 27205,
        title: 'Inception',
        job: 'Director',
        poster_path: '/inception.jpg',
        popularity: 220,
        vote_average: 8.3,
        release_date: '2010-07-16',
      },
    ]);

    expect(movies.map((m) => m.id)).toEqual([27205, 157336, 200]);
    expect(movies.every((m) => m.media_type === 'movie')).toBe(true);
  });

  test('buildDirectorSearchUrl encodes director ID and name safely', () => {
    expect(buildDirectorSearchUrl({ id: 525, name: 'Christopher Nolan' })).toBe(
      '/search?director=525&directorName=Christopher%20Nolan'
    );
    expect(buildDirectorSearchUrl({ id: 123, name: 'Bong Joon-ho & Co.' })).toBe(
      '/search?director=123&directorName=Bong%20Joon-ho%20%26%20Co.'
    );
  });
});

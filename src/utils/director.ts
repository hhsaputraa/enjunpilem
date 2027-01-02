import { TMDBDirector, TMDBMediaItem, TMDBMovieCredits } from '@/types/tmdb';

type DirectedCrewItem = TMDBMediaItem & { job?: string | null };

export const extractMovieDirectors = (
  credits?: TMDBMovieCredits | null
): TMDBDirector[] => {
  if (!Array.isArray(credits?.crew)) return [];

  const seen = new Set<number>();
  const directors: TMDBDirector[] = [];

  for (const member of credits.crew) {
    if (!member || member.job !== 'Director') continue;
    if (typeof member.id !== 'number' || !Number.isFinite(member.id)) continue;
    const name = typeof member.name === 'string' ? member.name.trim() : '';
    if (!name || seen.has(member.id)) continue;

    seen.add(member.id);
    directors.push({
      id: member.id,
      name,
      profile_path: member.profile_path ?? null,
    });
  }

  return directors;
};

export const extractDirectedMovies = (
  crew?: DirectedCrewItem[] | null
): TMDBMediaItem[] => {
  if (!Array.isArray(crew)) return [];

  const seen = new Set<number>();
  const movies: TMDBMediaItem[] = [];

  for (const item of crew) {
    if (!item || item.job !== 'Director') continue;
    const numericId = Number(item.id);
    if (!Number.isFinite(numericId) || numericId <= 0 || seen.has(numericId)) continue;

    seen.add(numericId);
    movies.push({
      ...item,
      id: numericId,
      media_type: 'movie',
    });
  }

  return movies.sort((a, b) => {
    const hasPosterA = a.poster_path ? 1 : 0;
    const hasPosterB = b.poster_path ? 1 : 0;
    if (hasPosterB !== hasPosterA) return hasPosterB - hasPosterA;

    const popDiff = (b.popularity ?? 0) - (a.popularity ?? 0);
    if (popDiff !== 0) return popDiff;

    const ratingDiff = (b.vote_average ?? 0) - (a.vote_average ?? 0);
    if (ratingDiff !== 0) return ratingDiff;

    return (b.release_date || '').localeCompare(a.release_date || '');
  });
};

export const buildDirectorSearchUrl = (
  director: Pick<TMDBDirector, 'id' | 'name'>
): string => {
  return `/search?director=${encodeURIComponent(String(director.id))}&directorName=${encodeURIComponent(director.name)}`;
};

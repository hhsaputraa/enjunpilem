const IMDB_ID_PATTERN = /^tt\d+$/;

export interface ImdbIdentifiable {
  imdb_id?: string | null;
  external_ids?: {
    imdb_id?: string | null;
  } | null;
}

export const extractImdbId = (item?: ImdbIdentifiable | null): string | null => {
  const raw = item?.imdb_id ?? item?.external_ids?.imdb_id;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return IMDB_ID_PATTERN.test(trimmed) ? trimmed : null;
};

export const buildImdbUrl = (imdbId?: string | null): string | null => {
  if (typeof imdbId !== 'string') return null;
  const trimmed = imdbId.trim();
  if (!IMDB_ID_PATTERN.test(trimmed)) return null;
  return `https://www.imdb.com/title/${trimmed}/`;
};

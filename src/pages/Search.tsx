import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clapperboard, X } from 'lucide-react';
import { searchContent, getMoviesByDirector, getPersonName } from '@/services/tmdb';
import { MovieCard } from '@/components/MovieCard';
import { SearchBar } from '@/components/SearchBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TMDBMediaItem } from '@/types/tmdb';

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const rawDirectorId = searchParams.get('director') || '';
  const directorId = /^\d+$/.test(rawDirectorId) ? rawDirectorId : '';
  const directorNameParam = searchParams.get('directorName')?.trim() || '';
  const isDirectorMode = Boolean(directorId);

  const { data: searchResults, isLoading: isSearchLoading } = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchContent(query),
    enabled: !isDirectorMode && Boolean(query.trim()),
  });

  const { data: directorMovies = [], isLoading: isDirectorLoading } = useQuery({
    queryKey: ['director-movies', directorId],
    queryFn: () => getMoviesByDirector(directorId),
    enabled: isDirectorMode,
    staleTime: 10 * 60 * 1000,
  });

  const { data: fetchedDirectorName } = useQuery({
    queryKey: ['person-name', directorId],
    queryFn: () => getPersonName(directorId),
    enabled: isDirectorMode && !directorNameParam,
    staleTime: 60 * 60 * 1000,
  });

  const resolvedDirectorName = directorNameParam || fetchedDirectorName || 'Sutradara';
  const filteredSearchResults = Array.isArray(searchResults)
    ? (searchResults as TMDBMediaItem[]).filter(
        (item) => item?.media_type === 'movie' || item?.media_type === 'tv'
      )
    : [];

  const displayResults = isDirectorMode ? directorMovies : filteredSearchResults;
  const isLoading = isDirectorMode ? isDirectorLoading : isSearchLoading;

  const clearDirectorFilter = () => {
    setSearchParams({});
  };

  return (
    <div className="min-h-screen p-6 bg-background">
      <div className="max-w-7xl mx-auto">
        <SearchBar />

        <section className="mt-10">
          {isDirectorMode ? (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <Clapperboard className="h-6 w-6 text-primary shrink-0" aria-hidden="true" />
                <h2 className="text-2xl font-semibold">
                  Film disutradarai oleh <span className="text-primary">{resolvedDirectorName}</span>
                </h2>
                {!isLoading && (
                  <Badge variant="secondary" className="text-xs">
                    {displayResults.length} film
                  </Badge>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearDirectorFilter}
                className="gap-1.5 rounded-xl"
              >
                <X className="h-4 w-4" />
                Hapus Filter
              </Button>
            </div>
          ) : (
            <h2 className="text-2xl font-semibold mb-6">
              {query ? `Search Results for "${query}"` : 'Search Movies & TV Shows'}
            </h2>
          )}

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="aspect-[2/3] rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : displayResults.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              {isDirectorMode
                ? `Belum ada film yang ditemukan untuk sutradara ${resolvedDirectorName}.`
                : query
                  ? `Tidak ada hasil yang cocok untuk "${query}".`
                  : 'Ketik judul film atau serial untuk mulai mencari.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {displayResults.map((item: TMDBMediaItem, idx: number) => (
                <MovieCard
                  key={`${item.media_type || 'movie'}-${item.id}`}
                  id={Number(item.id)}
                  title={item.title || item.name || 'Untitled'}
                  posterPath={item.poster_path || ''}
                  overview={item.overview || ''}
                  mediaType={isDirectorMode ? 'movie' : item.media_type === 'tv' ? 'tv' : 'movie'}
                  voteAverage={item.vote_average}
                  releaseDate={item.release_date || item.first_air_date}
                  priority={idx < 4}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Search;

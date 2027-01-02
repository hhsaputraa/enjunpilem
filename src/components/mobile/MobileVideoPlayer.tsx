'use client';

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useStreamingServer } from '@/hooks/useStreamingServer';
import { StreamingServer } from '@/services/streaming';
import { ServerSelector } from '@/components/ServerSelector';
import { useVidrockProgress } from '@/hooks/useVidrockProgress';
import { preconnectStreamingServer } from '@/utils/prefetchWatch';

interface MobileVideoPlayerProps {
  movieId: string;
  movieTitle: string;
  type: 'movie' | 'tv';
  posterPath?: string;
  backdropPath?: string;
  season?: number;
  episode?: number;
  ready?: boolean;
  onClose?: () => void;
  headerAction?: React.ReactNode;
  className?: string;
}

export const MobileVideoPlayer: React.FC<MobileVideoPlayerProps> = ({
  movieId,
  movieTitle,
  type,
  posterPath,
  backdropPath,
  season = 1,
  episode = 1,
  ready = true,
  onClose,
  headerAction,
  className,
}) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [slowServer, setSlowServer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { server, setServer, getEmbedUrl } = useStreamingServer();

  useEffect(() => {
    preconnectStreamingServer(server);
  }, [server]);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    setSlowServer(false);
  }, [server, movieId, season, episode]);

  useEffect(() => {
    if (!isLoading || !ready) {
      setSlowServer(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowServer(true), 8000);
    return () => window.clearTimeout(timer);
  }, [isLoading, ready, server, movieId, season, episode]);

  const alternateServer: StreamingServer = server === 'vidrock' ? 'vidsrc' : 'vidrock';
  const alternateServerLabel = alternateServer === 'vidrock' ? 'Server 2' : 'Server 1';

  // Track Vidrock iframe progress & sync to Supabase + LocalStorage
  useVidrockProgress({
    mediaId: parseInt(movieId) || 0,
    mediaType: type,
    title: movieTitle,
    posterPath,
    backdropPath,
    season,
    episode,
    enabled: !!movieId && server === 'vidrock',
  });

  const handleBack = () => {
    if (onClose) {
      onClose();
    } else {
      navigate(-1);
    }
  };

  const handleServerChange = (newServer: StreamingServer) => {
    if (newServer !== server) {
      setIsLoading(true);
      setError(null);
      setServer(newServer);
    }
  };

  return (
    <div className="w-full">
      {/* Clean Top Bar Above Video (No Overlay Blocking Iframe or Blur Recompositing) */}
      <div className="sticky top-0 z-40 flex items-center justify-between gap-2 bg-background/95 border-b border-border/50 px-3 py-2 pt-safe-top">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Button
            type="button"
            onClick={handleBack}
            size="icon"
            variant="ghost"
            aria-label="Kembali"
            className="h-9 w-9 rounded-full shrink-0 text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <h4 className="text-foreground text-sm font-semibold truncate leading-tight">
              {movieTitle}
            </h4>
            {type === 'tv' && (
              <p className="text-[11px] text-muted-foreground font-medium">
                Season {season} • Episode {episode}
              </p>
            )}
          </div>
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {/* Video Player Container */}
      <div className={cn('relative w-full bg-black overflow-hidden aspect-video', className)}>
        {/* Loading State */}
        {(isLoading || !ready) && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-20 px-4">
            <div className="flex flex-col items-center space-y-3 text-center">
              <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
              <p className="text-white/80 text-xs font-medium tracking-wide">
                Menghubungkan ke {server === 'vidrock' ? 'Server 2' : 'Server 1'}...
              </p>
              {slowServer && ready && (
                <div className="flex flex-col items-center gap-1.5 pt-1">
                  <p className="text-[11px] text-white/60">Server agak lambat merespons?</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleServerChange(alternateServer)}
                    className="h-8 rounded-xl text-xs font-semibold"
                  >
                    Pindah ke {alternateServerLabel}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-20 p-4">
            <div className="text-center space-y-3 max-w-sm">
              <p className="text-white font-bold text-sm">Gagal memuat pemutar video</p>
              <p className="text-xs text-gray-400 leading-relaxed">{error}</p>
              <Button
                type="button"
                onClick={() => {
                  setError(null);
                  setIsLoading(true);
                }}
                variant="outline"
                size="sm"
                className="text-white border-white/20 hover:bg-white hover:text-black rounded-xl text-xs"
              >
                Coba Lagi
              </Button>
            </div>
          </div>
        )}

        {/* Video Player IFrame */}
        {ready && (
          <iframe
            key={`${server}-${movieId}-${season}-${episode}`}
            src={getEmbedUrl(type, movieId, season, episode)}
            title={movieTitle}
            className="w-full h-full border-0 z-10"
            allowFullScreen
            scrolling="no"
            allow="autoplay; encrypted-media; picture-in-picture"
            onLoad={() => setIsLoading(false)}
          />
        )}
      </div>

      {/* Server Selector Strip */}
      <div className="px-3 py-2.5 bg-card/70 border-b border-border/50 flex items-center justify-between gap-2 flex-wrap">
        <ServerSelector
          currentServer={server}
          onSelectServer={handleServerChange}
          size="sm"
        />
        <span className="text-[11px] text-muted-foreground">Lag? Ganti server</span>
      </div>
    </div>
  );
};

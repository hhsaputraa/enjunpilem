import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchBarProps {
  className?: string;
  collapsible?: boolean;
}

export const SearchBar = ({ className, collapsible = false }: SearchBarProps) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!collapsible || !isOpen) return;

    inputRef.current?.focus();

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [collapsible, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    if (collapsible) {
      setIsOpen(false);
    }
  };

  const handleClearOrClose = () => {
    if (query) {
      setQuery('');
      inputRef.current?.focus();
      return;
    }
    if (collapsible) {
      setIsOpen(false);
    }
  };

  if (collapsible) {
    return (
      <div ref={containerRef} className={cn('relative flex items-center', className)}>
        {!isOpen ? (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Search"
            className="group inline-flex h-9 items-center rounded-full px-2.5 text-[13px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105"
              aria-hidden="true"
            />
            <span className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity,margin] duration-200 ease-out motion-reduce:transition-none group-hover:ml-2 group-hover:grid-cols-[1fr] group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:grid-cols-[1fr] group-focus-visible:opacity-100">
              <span className="overflow-hidden whitespace-nowrap leading-none">Search</span>
            </span>
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="relative z-20 flex h-9 w-[190px] items-center gap-2 rounded-full border border-border/70 bg-background/95 px-3 shadow-sm transition-colors focus-within:border-primary/60 lg:w-[220px] xl:w-[250px] animate-in fade-in duration-150"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari film atau serial..."
              aria-label="Cari film atau serial"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              onClick={handleClearOrClose}
              aria-label={query ? 'Hapus pencarian' : 'Tutup pencarian'}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <form
        onSubmit={handleSubmit}
        className="flex h-11 w-full items-center gap-2.5 rounded-2xl border border-border/70 bg-card/60 px-4 shadow-sm transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/15"
      >
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari film atau serial..."
          aria-label="Cari film atau serial"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={handleClearOrClose}
            aria-label="Hapus pencarian"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </form>
    </div>
  );
};

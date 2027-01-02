import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { LogoImage } from '@/components/LogoImage';

const CURRENT_YEAR = new Date().getFullYear();

const EXPLORE_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/navmovies', label: 'Film' },
  { to: '/navtvshows', label: 'Serial TV' },
  { to: '/search', label: 'Pencarian' },
] as const;

const LIBRARY_LINKS = [
  { to: '/collections', label: 'Koleksi Saya' },
  { to: '/shared-films', label: 'Shared Films' },
  { to: '/watchlist', label: 'Watchlist' },
  { to: '/favorites', label: 'Favorit' },
] as const;

const handleScrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const Footer = memo(() => {
  return (
    <footer
      className="mt-16 border-t border-border/60 bg-card/30"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 260px' }}
    >
      <div className="container mx-auto px-4 lg:px-6 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 lg:gap-12">
          {/* Brand */}
          <div className="md:col-span-6 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group w-fit">
              <LogoImage
                size={32}
                priority={false}
                className="h-8 w-8 rounded-lg object-cover"
              />
              <span className="text-lg font-bold tracking-tight text-foreground">
                Enjun<span className="text-primary">Pilem</span>
              </span>
            </Link>

            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              Temukan, tonton, dan kurasi film maupun serial TV favoritmu dalam satu tempat yang
              rapi dan ringan.
            </p>

            <p className="text-xs text-muted-foreground/75">
              Metadata film &amp; serial didukung oleh{' '}
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
              >
                TMDB
              </a>
              .
            </p>
          </div>

          {/* Explore */}
          <nav aria-label="Jelajahi" className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground/80 mb-3.5">
              Jelajahi
            </h2>
            <ul className="space-y-2.5">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Library */}
          <nav aria-label="Koleksi dan daftar" className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground/80 mb-3.5">
              Koleksi &amp; Daftar
            </h2>
            <ul className="space-y-2.5">
              {LIBRARY_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© {CURRENT_YEAR} EnjunPilem · v2.1.0</p>
          <button
            type="button"
            onClick={handleScrollToTop}
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>Kembali ke atas</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
});

Footer.displayName = 'Footer';

export default Footer;

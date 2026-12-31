-- ============================================================================
-- EnjunPilem CMS: Dynamic Page Sections, Manual Curated Items & Admin Security
-- ============================================================================

-- 1. Admin Users table (isolated from profiles so users can never self-promote)
CREATE TABLE IF NOT EXISTS public.admin_users (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Admin check helper function (SECURITY DEFINER so RLS policies can call it safely)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- Users may only see whether their own UUID is in admin_users
DROP POLICY IF EXISTS "Users can check own admin status" ON public.admin_users;
CREATE POLICY "Users can check own admin status"
ON public.admin_users
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Dynamic Page Sections table (Home, Movies, TV Shows)
CREATE TABLE IF NOT EXISTS public.page_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    page_key TEXT NOT NULL CHECK (page_key IN ('home', 'movies', 'tv')),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    subtitle TEXT,
    badge_text TEXT,
    icon TEXT NOT NULL DEFAULT 'Film',
    accent_color TEXT NOT NULL DEFAULT 'primary',
    layout_type TEXT NOT NULL DEFAULT 'poster_row' CHECK (
      layout_type IN (
        'hero',
        'poster_row',
        'ranked_top10',
        'backdrop_row',
        'featured_spotlight',
        'bento_showcase',
        'quick_chips'
      )
    ),
    source_type TEXT NOT NULL DEFAULT 'tmdb_preset' CHECK (
      source_type IN (
        'tmdb_preset',
        'tmdb_discover',
        'tmdb_list',
        'tmdb_collection',
        'supabase_collection',
        'manual_curated'
      )
    ),
    source_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    show_view_all BOOLEAN NOT NULL DEFAULT true,
    visible_on TEXT NOT NULL DEFAULT 'all' CHECK (visible_on IN ('all', 'desktop', 'mobile')),
    schedule_start TIMESTAMP WITH TIME ZONE,
    schedule_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_page_sections_page_order
  ON public.page_sections (page_key, sort_order);

CREATE INDEX IF NOT EXISTS idx_page_sections_slug
  ON public.page_sections (slug);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.set_page_sections_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_page_sections_updated_at ON public.page_sections;
CREATE TRIGGER trg_page_sections_updated_at
  BEFORE UPDATE ON public.page_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.set_page_sections_updated_at();

ALTER TABLE public.page_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active page sections" ON public.page_sections;
CREATE POLICY "Public can read active page sections"
ON public.page_sections
FOR SELECT
TO anon, authenticated
USING (
  (
    is_active = true
    AND (schedule_start IS NULL OR schedule_start <= now())
    AND (schedule_end IS NULL OR schedule_end >= now())
  )
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can insert page sections" ON public.page_sections;
CREATE POLICY "Admins can insert page sections"
ON public.page_sections
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update page sections" ON public.page_sections;
CREATE POLICY "Admins can update page sections"
ON public.page_sections
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete page sections" ON public.page_sections;
CREATE POLICY "Admins can delete page sections"
ON public.page_sections
FOR DELETE
TO authenticated
USING (public.is_admin());

-- 3. Manual Curated Items (for custom hero slides, editor picks, spotlight)
CREATE TABLE IF NOT EXISTS public.page_section_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID NOT NULL REFERENCES public.page_sections(id) ON DELETE CASCADE,
    media_id INTEGER NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    poster_path TEXT,
    backdrop_path TEXT,
    overview TEXT,
    release_date TEXT,
    vote_average NUMERIC,
    custom_tagline TEXT,
    custom_badge TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_page_section_items_section_order
  ON public.page_section_items (section_id, sort_order);

ALTER TABLE public.page_section_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read items of visible sections" ON public.page_section_items;
CREATE POLICY "Public can read items of visible sections"
ON public.page_section_items
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.page_sections ps
    WHERE ps.id = page_section_items.section_id
      AND (
        (
          ps.is_active = true
          AND (ps.schedule_start IS NULL OR ps.schedule_start <= now())
          AND (ps.schedule_end IS NULL OR ps.schedule_end >= now())
        )
        OR public.is_admin()
      )
  )
);

DROP POLICY IF EXISTS "Admins can insert page section items" ON public.page_section_items;
CREATE POLICY "Admins can insert page section items"
ON public.page_section_items
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update page section items" ON public.page_section_items;
CREATE POLICY "Admins can update page section items"
ON public.page_section_items
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete page section items" ON public.page_section_items;
CREATE POLICY "Admins can delete page section items"
ON public.page_section_items
FOR DELETE
TO authenticated
USING (public.is_admin());

-- ============================================================================
-- 4. Starter Pack Seed Data (Idempotent via ON CONFLICT DO NOTHING)
-- ============================================================================

INSERT INTO public.page_sections (
  page_key, slug, title, subtitle, badge_text, icon, accent_color,
  layout_type, source_type, source_config, sort_order, is_active, show_view_all
)
VALUES
  -- ==================== HOME (/) ====================
  (
    'home', 'home-hero', 'Sorotan Utama Hari Ini',
    'Film dan serial paling ramai dibicarakan hari ini', 'TRENDING', 'Flame', 'primary',
    'hero', 'tmdb_preset', '{"preset":"trending_all_day","max_items":5}'::jsonb,
    0, true, false
  ),
  (
    'home', 'home-top10-week', 'Top 10 Minggu Ini',
    'Peringkat tontonan paling populer di seluruh dunia', 'TOP 10', 'Trophy', 'amber',
    'ranked_top10', 'tmdb_preset', '{"preset":"trending_all_week","max_items":10}'::jsonb,
    1, true, true
  ),
  (
    'home', 'home-now-playing', 'Sedang Tayang di Bioskop',
    'Rilisan layar lebar terbaru dengan tampilan sinematik', 'BARU', 'Ticket', 'sky',
    'backdrop_row', 'tmdb_preset', '{"preset":"now_playing","max_items":10}'::jsonb,
    2, true, true
  ),
  (
    'home', 'home-enjun-choice', 'Top Choice by Enjun',
    'Kurasi spesial pilihan tim EnjunPilem', 'KURASI', 'Star', 'amber',
    'poster_row', 'tmdb_list', '{"list_slug":"enjun-choice","max_items":12}'::jsonb,
    3, true, true
  ),
  (
    'home', 'home-editor-spotlight', 'Pilihan Editor Minggu Ini',
    'Karya sinematik rating tinggi yang wajib masuk daftar tontonan', 'SPOTLIGHT', 'Sparkles', 'violet',
    'featured_spotlight', 'tmdb_discover',
    '{"media_type":"movie","vote_average_gte":7.8,"vote_count_gte":1000,"sort_by":"popularity.desc","max_items":3}'::jsonb,
    4, true, false
  ),
  (
    'home', 'home-kdrama-hits', 'Drakor & Serial Korea Hits',
    'Drama Korea terbaru dan paling dicari', 'K-DRAMA', 'Heart', 'rose',
    'poster_row', 'tmdb_discover',
    '{"media_type":"tv","with_original_language":"ko","vote_count_gte":50,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    5, true, true
  ),
  (
    'home', 'home-anime-series', 'Anime Wajib Tonton',
    'Serial anime Jepang dengan cerita dan visual terbaik', 'ANIME', 'Zap', 'cyan',
    'poster_row', 'tmdb_discover',
    '{"media_type":"tv","with_genres":[16],"with_original_language":"ja","vote_average_gte":7.5,"vote_count_gte":150,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    6, true, true
  ),
  (
    'home', 'home-indonesian-cinema', 'Sinema Indonesia Pilihan',
    'Film kebanggaan tanah air dari berbagai genre', 'LOKAL', 'Clapperboard', 'emerald',
    'bento_showcase', 'tmdb_discover',
    '{"media_type":"movie","with_original_language":"id","vote_count_gte":15,"sort_by":"popularity.desc","max_items":5}'::jsonb,
    7, true, true
  ),
  (
    'home', 'home-letterbox250', 'Top 250 Letterboxd',
    'Daftar film paling dipuja para sinefil dunia', 'SINEFIL', 'Flame', 'rose',
    'poster_row', 'tmdb_list', '{"list_slug":"250-letterbox","max_items":12}'::jsonb,
    8, true, true
  ),
  (
    'home', 'home-oscar-won', 'Pemenang Academy Awards',
    'Koleksi film peraih piala Oscar sepanjang masa', 'OSCAR', 'Award', 'amber',
    'poster_row', 'tmdb_list', '{"list_slug":"oscar-won","max_items":12}'::jsonb,
    9, true, true
  ),
  (
    'home', 'home-upcoming', 'Segera Tayang',
    'Film yang paling dinanti dalam waktu dekat', 'UPCOMING', 'Calendar', 'blue',
    'poster_row', 'tmdb_preset', '{"preset":"upcoming_movies","max_items":12}'::jsonb,
    10, true, true
  ),

  -- ==================== MOVIES (/navmovies) ====================
  (
    'movies', 'movies-hero', 'Film Unggulan',
    'Blockbuster hingga film indie pilihan terbaik', 'MOVIES', 'Film', 'primary',
    'hero', 'tmdb_preset', '{"preset":"trending_movie_week","max_items":5}'::jsonb,
    0, true, false
  ),
  (
    'movies', 'movies-quick-chips', 'Jelajahi Mood & Genre Film',
    'Pilih kategori cepat sesuai suasana hatimu', NULL, 'Compass', 'primary',
    'quick_chips', 'tmdb_discover',
    '{"media_type":"movie","chips":[{"label":"Action","slug":"movies-scifi-thriller","icon":"Zap","params":{"media_type":"movie","with_genres":[28],"sort_by":"popularity.desc"}},{"label":"Horor","slug":"movies-horror-picks","icon":"Ghost","params":{"media_type":"movie","with_genres":[27],"vote_average_gte":6.5,"vote_count_gte":150,"sort_by":"popularity.desc"}},{"label":"Sci-Fi","slug":"movies-scifi-thriller","icon":"Rocket","params":{"media_type":"movie","with_genres":[878],"vote_count_gte":200,"sort_by":"popularity.desc"}},{"label":"Komedi","slug":"movies-comedy","icon":"Smile","params":{"media_type":"movie","with_genres":[35],"vote_average_gte":6.8,"vote_count_gte":200,"sort_by":"popularity.desc"}},{"label":"Indonesia","slug":"movies-indonesia","icon":"Clapperboard","params":{"media_type":"movie","with_original_language":"id","sort_by":"popularity.desc"}},{"label":"Korea & Jepang","slug":"movies-asian-cinema","icon":"Globe","params":{"media_type":"movie","with_original_language":"ko","sort_by":"popularity.desc"}}]}'::jsonb,
    1, true, false
  ),
  (
    'movies', 'movies-top10', 'Top 10 Film Minggu Ini',
    'Film paling banyak ditonton minggu ini', 'TOP 10', 'Trophy', 'amber',
    'ranked_top10', 'tmdb_preset', '{"preset":"trending_movie_week","max_items":10}'::jsonb,
    2, true, true
  ),
  (
    'movies', 'movies-now-playing', 'Sedang Tayang di Bioskop',
    'Tampilan widescreen rilisan bioskop terbaru', 'BIOSKOP', 'Ticket', 'sky',
    'backdrop_row', 'tmdb_preset', '{"preset":"now_playing","max_items":10}'::jsonb,
    3, true, true
  ),
  (
    'movies', 'movies-scifi-thriller', 'Mind-Bending Sci-Fi & Thriller',
    'Film penuh plot twist dan dunia futuristik', 'GENRE', 'Rocket', 'violet',
    'poster_row', 'tmdb_discover',
    '{"media_type":"movie","with_genres":[878,53],"vote_average_gte":7.0,"vote_count_gte":300,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    4, true, true
  ),
  (
    'movies', 'movies-a24-spotlight', 'Spotlight Studio A24',
    'Sinema modern berani dan artistik dari A24', 'STUDIO', 'Sparkles', 'amber',
    'featured_spotlight', 'tmdb_discover',
    '{"media_type":"movie","with_companies":[41077],"vote_average_gte":7.0,"vote_count_gte":200,"sort_by":"popularity.desc","max_items":3}'::jsonb,
    5, true, false
  ),
  (
    'movies', 'movies-horror-picks', 'Horor Rating Tinggi',
    'Bukan jumpscare murahan — horor berkualitas tinggi', 'HOROR', 'Ghost', 'rose',
    'poster_row', 'tmdb_discover',
    '{"media_type":"movie","with_genres":[27],"vote_average_gte":6.6,"vote_count_gte":250,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    6, true, true
  ),
  (
    'movies', 'movies-asian-cinema', 'Sinema Korea Terbaik',
    'Thriller, drama, dan aksi kelas dunia dari Korea Selatan', 'ASIA', 'Globe', 'cyan',
    'poster_row', 'tmdb_discover',
    '{"media_type":"movie","with_original_language":"ko","vote_average_gte":7.0,"vote_count_gte":100,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    7, true, true
  ),
  (
    'movies', 'movies-harry-potter', 'Franchise Legendaris: Harry Potter',
    'Maraton dunia sihir Hogwarts dari awal sampai akhir', 'FRANCHISE', 'Wand2', 'violet',
    'bento_showcase', 'tmdb_collection', '{"collection_id":1241,"max_items":5}'::jsonb,
    8, true, true
  ),
  (
    'movies', 'movies-nolan', 'Christopher Nolan Collection',
    'Filmografi lengkap sang maestro sinema modern', 'SUTRADARA', 'Film', 'blue',
    'poster_row', 'tmdb_list', '{"list_slug":"nolan-film","max_items":12}'::jsonb,
    9, true, true
  ),
  (
    'movies', 'movies-hidden-gems', 'Hidden Gems Rating 7.8+',
    'Film luar biasa yang wajib kamu temukan', 'PERMATA', 'Gem', 'emerald',
    'poster_row', 'tmdb_discover',
    '{"media_type":"movie","vote_average_gte":7.8,"vote_count_gte":400,"sort_by":"vote_average.desc","max_items":12}'::jsonb,
    10, true, true
  ),
  (
    'movies', 'movies-indonesia', 'Film Indonesia Populer',
    'Pilihan film Indonesia terbaru dan terfavorit', 'LOKAL', 'Clapperboard', 'emerald',
    'poster_row', 'tmdb_discover',
    '{"media_type":"movie","with_original_language":"id","vote_count_gte":10,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    11, true, true
  ),

  -- ==================== TV SHOWS (/navtvshows) ====================
  (
    'tv', 'tv-hero', 'Serial TV Unggulan',
    'Serial paling seru yang lagi jadi bahan obrolan', 'SERIES', 'Tv', 'cyan',
    'hero', 'tmdb_preset', '{"preset":"trending_tv_week","max_items":5}'::jsonb,
    0, true, false
  ),
  (
    'tv', 'tv-quick-chips', 'Pilih Network & Kategori',
    'Langsung lompat ke katalog platform atau genre favoritmu', NULL, 'Tv', 'cyan',
    'quick_chips', 'tmdb_discover',
    '{"media_type":"tv","chips":[{"label":"Netflix","slug":"tv-netflix-originals","icon":"Flame","params":{"media_type":"tv","with_networks":[213],"sort_by":"popularity.desc"}},{"label":"HBO Prestige","slug":"tv-hbo-spotlight","icon":"Crown","params":{"media_type":"tv","with_networks":[49],"sort_by":"popularity.desc"}},{"label":"K-Drama","slug":"tv-kdrama","icon":"Heart","params":{"media_type":"tv","with_original_language":"ko","sort_by":"popularity.desc"}},{"label":"Anime","slug":"tv-anime-top","icon":"Zap","params":{"media_type":"tv","with_genres":[16],"with_original_language":"ja","sort_by":"popularity.desc"}},{"label":"Crime & Mystery","slug":"tv-crime-mystery","icon":"Shield","params":{"media_type":"tv","with_genres":[80,9648],"sort_by":"popularity.desc"}},{"label":"Sitcom & Komedi","slug":"tv-comedy","icon":"Smile","params":{"media_type":"tv","with_genres":[35],"sort_by":"popularity.desc"}}]}'::jsonb,
    1, true, false
  ),
  (
    'tv', 'tv-top10', 'Top 10 Serial Minggu Ini',
    'Serial TV paling populer di minggu ini', 'TOP 10', 'Trophy', 'amber',
    'ranked_top10', 'tmdb_preset', '{"preset":"trending_tv_week","max_items":10}'::jsonb,
    2, true, true
  ),
  (
    'tv', 'tv-airing-today', 'Tayang Hari Ini & Episode Baru',
    'Jangan ketinggalan episode terbaru hari ini', 'ON AIR', 'Radio', 'sky',
    'backdrop_row', 'tmdb_preset', '{"preset":"airing_today_tv","max_items":10}'::jsonb,
    3, true, true
  ),
  (
    'tv', 'tv-kdrama', 'K-Drama Terpopuler',
    'Romansa, thriller, hingga makjang terbaik dari Korea', 'K-DRAMA', 'Heart', 'rose',
    'poster_row', 'tmdb_discover',
    '{"media_type":"tv","with_original_language":"ko","vote_count_gte":40,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    4, true, true
  ),
  (
    'tv', 'tv-hbo-spotlight', 'Prestige Series: HBO & Apple TV+',
    'Serial berkualitas sinema dengan produksi kelas atas', 'PRESTIGE', 'Crown', 'violet',
    'featured_spotlight', 'tmdb_discover',
    '{"media_type":"tv","with_networks":[49,2552],"vote_average_gte":7.8,"vote_count_gte":200,"sort_by":"popularity.desc","max_items":3}'::jsonb,
    5, true, false
  ),
  (
    'tv', 'tv-anime-top', 'Anime Series Rating Tertinggi',
    'Petualangan epik dan shonen/seinen favorit penggemar', 'ANIME', 'Zap', 'cyan',
    'poster_row', 'tmdb_discover',
    '{"media_type":"tv","with_genres":[16],"with_original_language":"ja","vote_average_gte":7.8,"vote_count_gte":200,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    6, true, true
  ),
  (
    'tv', 'tv-netflix-originals', 'Netflix Originals Pilihan',
    'Serial orisinal populer yang bikin lupa waktu', 'NETFLIX', 'Flame', 'rose',
    'poster_row', 'tmdb_discover',
    '{"media_type":"tv","with_networks":[213],"vote_average_gte":7.2,"vote_count_gte":150,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    7, true, true
  ),
  (
    'tv', 'tv-crime-mystery', 'Crime, Mystery & Thriller',
    'Investigasi gelap dan teka-teki penuh ketegangan', 'THRILLER', 'Shield', 'amber',
    'bento_showcase', 'tmdb_discover',
    '{"media_type":"tv","with_genres":[80,9648],"vote_average_gte":7.5,"vote_count_gte":200,"sort_by":"popularity.desc","max_items":5}'::jsonb,
    8, true, true
  ),
  (
    'tv', 'tv-comedy', 'Sitcom & Komedi Santai',
    'Tontonan ringan pelepas penat sepulang kerja', 'KOMEDI', 'Smile', 'emerald',
    'poster_row', 'tmdb_discover',
    '{"media_type":"tv","with_genres":[35],"vote_average_gte":7.3,"vote_count_gte":200,"sort_by":"popularity.desc","max_items":12}'::jsonb,
    9, true, true
  ),
  (
    'tv', 'tv-top-rated', 'Serial Rating Tertinggi Sepanjang Masa',
    'Mahakarya serial televisi dengan skor tertinggi', 'LEGEND', 'Star', 'amber',
    'poster_row', 'tmdb_preset', '{"preset":"top_rated_tv","max_items":12}'::jsonb,
    10, true, true
  )
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- PENTING (Langkah Aktivasi Admin Pertama Kali):
-- Jalankan perintah berikut di Supabase SQL Editor dengan mengganti UUID
-- menjadi User ID akun admin Anda (sama dengan VITE_ALLOWED_ADMIN_ID):
--
--   INSERT INTO public.admin_users (user_id, role)
--   VALUES ('<PASTE-YOUR-USER-UUID-HERE>', 'super_admin')
--   ON CONFLICT (user_id) DO NOTHING;
-- ============================================================================

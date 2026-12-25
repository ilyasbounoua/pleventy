CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source text NOT NULL,
  source_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  url text NOT NULL,
  title text NOT NULL,
  summary text,
  venue text,
  address text,
  city text,
  postal_code text,
  location geography(Point, 4326),
  start_date date NOT NULL,
  end_date date NOT NULL,
  has_sessions boolean NOT NULL,
  is_one_off boolean NOT NULL,
  price_type text NOT NULL CHECK (price_type IN ('free', 'conditional', 'paid', 'unknown')),
  price_min numeric,
  price_max numeric,
  price_text text,
  age_min integer,
  age_max integer,
  audience_text text,
  categories text[] NOT NULL DEFAULT '{other}',
  sold_out boolean NOT NULL DEFAULT false,
  search_text text NOT NULL DEFAULT '',
  duplicate_of bigint REFERENCES events ON DELETE SET NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  review_reason text,
  reports integer NOT NULL DEFAULT 0,
  UNIQUE (source, source_id)
);

CREATE INDEX IF NOT EXISTS events_location_idx ON events USING gist (location);

CREATE INDEX IF NOT EXISTS events_search_text_idx ON events USING gin (search_text gin_trgm_ops);

CREATE INDEX IF NOT EXISTS events_duplicate_of_idx ON events (duplicate_of);

CREATE TABLE IF NOT EXISTS sessions (
  event_id bigint NOT NULL REFERENCES events ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  PRIMARY KEY (event_id, starts_at)
);

CREATE INDEX IF NOT EXISTS sessions_starts_at_idx ON sessions (starts_at);

CREATE TABLE IF NOT EXISTS place_requests (
  id bigint PRIMARY KEY,
  name text NOT NULL,
  country text NOT NULL,
  requests integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS subscribers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  token text NOT NULL UNIQUE,
  lang text NOT NULL CHECK (lang IN ('fr', 'en')),
  place text,
  skipped_categories text[] NOT NULL DEFAULT '{}',
  confirmed boolean NOT NULL DEFAULT false,
  sent_for date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS uses (
  id text NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS uses_id_idx ON uses (id);

CREATE INDEX IF NOT EXISTS uses_expires_at_idx ON uses (expires_at);

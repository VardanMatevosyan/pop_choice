
-- Create application schema
CREATE SCHEMA IF NOT EXISTS popchoice;

-- Enable pgvector in the extensions schema
CREATE EXTENSION IF NOT EXISTS vector
WITH SCHEMA extensions;

-- Create movies table
CREATE TABLE IF NOT EXISTS popchoice.movies (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title TEXT NOT NULL,
    release_year INTEGER,
    description TEXT NOT NULL,
    genres TEXT[],
    embedding extensions.vector(1536),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create HNSW index
CREATE INDEX IF NOT EXISTS movies_embedding_idx
ON popchoice.movies
USING hnsw (embedding extensions.vector_cosine_ops);

ALTER TABLE popchoice.movies
ADD CONSTRAINT movies_title_unique UNIQUE (title);


-- The Node.js backend connects directly to PostgreSQL using DATABASE_URL.
-- Keep this table inaccessible to browser clients unless you intentionally
-- configure Supabase RLS policies and use the Supabase Data API.
-- ALTER TABLE popchoice.movies ENABLE ROW LEVEL SECURITY;

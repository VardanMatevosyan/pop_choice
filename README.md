# PopChoice

PopChoice recommends one movie from the supplied movie catalog based on three free-text answers:
- a favorite movie and why the user likes it;
- the preferred release era;
- the desired mood.

## Architecture

- Node.js + Express backend
- Local Supabase stack managed by the Supabase CLI (Docker)
- Supabase PostgreSQL with the `vector` extension (`pgvector`)
- OpenAI `text-embedding-3-small` for movie and preference embeddings
- OpenAI `gpt-4o-mini` to choose one movie from the nearest candidates
- Static HTML/CSS/JavaScript frontend

The app connects directly to the local PostgreSQL database through the `pg` package. It does not expose database credentials or the OpenAI API key to the browser and does not require `@supabase/supabase-js`.

## Requirements

- Node.js 20 or newer
- Docker Desktop or Docker Engine with Docker Compose
- An OpenAI API key

## Setup

1. Install Node dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

3. Add your real `OPENAI_API_KEY` to `.env`. Do not commit `.env`.

4. Start the local Supabase stack:

https://supabase.com/docs/guides/self-hosting/docker?utm_source=chatgpt.com

Add 54322 port to the docker compose file to ports section for supabase-db to use directly postgresql.

   ```bash
   npm run db:start
   ```

5. Apply the database migration (creates `popchoice.movies`, enables `pgvector`, and creates the HNSW index):

   ```bash
   node ./scripts/ingest-movies.js
   ```

6. Start PopChoice:

   ```bash
   npm run dev
   ```

7. Open <http://localhost:3001>.


## Local Supabase endpoints

The default Supabase CLI configuration uses:

| Service | Address |
|---|---|
| Supabase API | http://localhost:54321 |
| PostgreSQL | localhost:54322 |
| Supabase Studio | http://localhost:54323 |
| PopChoice | http://localhost:3001 |
| Supabase UI | http://localhost:8000 |


Access the Supabase UI dashboard at <http://localhost:8000> to view the `popchoice.movies` table and its embedding vectors.
Use DASHBOARD_USERNAME and DASHBOARD_PASSWORD from `.env` copied from downloaded folder that contains all docker file for local running to log in.



## How recommendations work

1. The backend combines the user's favorite movie/reason, release-era preference, and mood into one text query.
2. The backend requests an embedding for that query.
3. PostgreSQL uses cosine distance against stored movie embeddings and returns the 10 nearest candidates.
4. The chat model selects exactly one candidate and returns a JSON object containing its numeric database ID and a short reason.
5. The backend validates the ID against the retrieved candidates and returns the corresponding database record.

The vector search narrows the catalog; the chat model makes the final choice. Vector similarity is not a probability or a guarantee of relevance.

## API

### `GET /api/health`

Checks whether PostgreSQL is reachable.

### `GET /api/movies`

Returns the movie catalog (without embedding vectors).

### `POST /api/movies/recommend`

Request:

```json
{
  "favorite": "The Shawshank Redemption; I like hopeful stories",
  "era": "Something released after 1990",
  "vibe": "Funny and light-hearted"
}
```

Response:

```json
{
  "recommendation": {
    "id": 1,
    "title": "Movie title",
    "releaseYear": 2022,
    "description": "Movie catalog description",
    "reason": "Why the movie fits the preferences."
  }
}
```

## Notes

- Embedding dimensions are configured as 1536 to match the default output dimensions of `text-embedding-3-small`.
- If you change the embedding model or its dimensions, update the database column and regenerate every movie embedding.
- The local Supabase stack is for development. Production deployment requires a separately configured and secured Supabase/PostgreSQL environment.
- The original project archive contained a `.env` file. It was deliberately excluded from this deliverable. If that file contained a real API key, revoke/rotate it and create a new key; do not reuse a key that was included in an archive.

import 'dotenv/config';
import movies from '../content.js';
import pool from '../config/database.js';
import { createEmbedding } from '../utils/ai-openai.js';

function extractGenres(description) {
  const match = description.match(/\.\s*([A-Za-z ,&-]+?)\s+film released in\s+\d{4}/i);
  return match ? match[1].split(/,\s*|\s+&\s+/).map((genre) => genre.trim()).filter(Boolean) : [];
}

async function main() {
  console.log(`Starting ingestion of ${movies.length} movies...`);
  let processed = 0;

  for (const movie of movies) {
    const title = movie.title.trim();
    const releaseYear = Number.parseInt(movie.releaseYear, 10) || null;
    const description = movie.content.trim();
    const genres = extractGenres(description);

    const existing = await pool.query(
      'SELECT id, description FROM popchoice.movies WHERE title = $1',
      [title]
    );

    // Reuse an existing vector when the catalog description has not changed.
    if (existing.rowCount && existing.rows[0].description === description) {
      await pool.query(
        `UPDATE popchoice.movies
         SET release_year = $2, genres = $3, updated_at = NOW()
         WHERE id = $1`,
        [existing.rows[0].id, releaseYear, genres]
      );
      processed += 1;
      console.log(`[${processed}/${movies.length}] Unchanged: ${title}`);
      continue;
    }

    const embedding = await createEmbedding(`${title} (${releaseYear ?? 'unknown year'}). ${description}`);
    const vector = `[${embedding.join(',')}]`;

    await pool.query(
      `INSERT INTO popchoice.movies (title, release_year, description, genres, embedding)
       VALUES ($1, $2, $3, $4, $5::extensions.vector)
       ON CONFLICT (title) DO UPDATE SET
         release_year = EXCLUDED.release_year,
         description = EXCLUDED.description,
         genres = EXCLUDED.genres,
         embedding = EXCLUDED.embedding,
         updated_at = NOW()`,
      [title, releaseYear, description, genres, vector]
    );

    processed += 1;
    console.log(`[${processed}/${movies.length}] Embedded: ${title}`);
  }

  console.log(`Ingestion complete. Processed ${processed} movies.`);
}

main()
  .catch((error) => {
    console.error('Movie ingestion failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

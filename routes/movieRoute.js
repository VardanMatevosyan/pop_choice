import express from 'express';
import pool from '../config/database.js';
import { createEmbedding, chooseMovie } from '../utils/ai-openai.js';
import { detectResponseLanguage } from '../utils/language-detector.js';



const router = express.Router();
const MAX_ANSWER_LENGTH = 1000;

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, title, release_year, description, genres FROM popchoice.movies ORDER BY id'
    );
    res.json({ movies: rows });
  } catch (error) {
    next(error);
  }
});

router.post('/recommend', async (req, res, next) => {
  try {
    const answers = {
      favorite: req.body?.favorite,
      era: req.body?.era,
      vibe: req.body?.vibe
    };

    const responseLanguage = detectResponseLanguage(answers);

    console.log('Detected response language:', responseLanguage);

    for (const [field, value] of Object.entries(answers)) {
      if (typeof value !== 'string' || !value.trim()) {
        return res.status(400).json({ error: `Please provide an answer for "${field}".` });
      }
      if (value.trim().length > MAX_ANSWER_LENGTH) {
        return res.status(400).json({ error: `The answer for "${field}" must not exceed ${MAX_ANSWER_LENGTH} characters.` });
      }
      answers[field] = value.trim();
    }

    const { rows: countRows } = await pool.query('SELECT COUNT(*)::int AS count FROM popchoice.movies WHERE embedding IS NOT NULL');
    if (countRows[0].count === 0) {
      return res.status(503).json({ error: 'The movie catalog has no embeddings yet. Run npm run movies:ingest.' });
    }

    const queryText = [
      `Favorite movie and why: ${answers.favorite}`,
      `Preferred release era: ${answers.era}`,
      `Desired mood: ${answers.vibe}`
    ].join('\n');

    const embedding = await createEmbedding(queryText);
    const vector = `[${embedding.join(',')}]`;
    const { rows: candidates } = await pool.query(
      `SELECT id, title, release_year, description, genres,
              1 - (embedding <=> $1::extensions.vector) AS similarity
       FROM popchoice.movies
       WHERE embedding IS NOT NULL
       ORDER BY embedding <=> $1::extensions.vector
       LIMIT $2`,
      [vector, 10]
    );

    if (candidates.length === 0) {
      return res.status(503).json({ error: 'No matching movies were found in the catalog.' });
    }

    const recommendation = await chooseMovie(answers, candidates, responseLanguage);
    res.json({ recommendation });
  } catch (error) {
    next(error);
  }
});

export default router;

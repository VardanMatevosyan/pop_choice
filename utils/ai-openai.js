import { openai, chatModel, embeddingModel } from '../config/config.js';

export async function createEmbedding(text) {
  const response = await openai.embeddings.create({
    model: embeddingModel,
    input: text,
    encoding_format: 'float'
  });
  return response.data[0].embedding;
}

export async function chooseMovie(answers, candidates, requiredResponseLanguage) {
  const catalog = candidates.map((movie) => ({
    id: Number(movie.id),
    title: movie.title,
    releaseYear: movie.release_year,
    description: movie.description
  }));

  const response = await openai.chat.completions.create({
    model: chatModel,
    temperature: 0.2,
    max_tokens: 300,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
            'You are PopChoice, a movie recommendation engine.',
            'Choose exactly ONE movie from the supplied candidate catalog.',
            'Select it only by its numeric id. Never invent a movie or use an id absent from the catalog.',
            'Consider the favorite movie and reason, preferred release era, and desired mood.',
            'Treat the favorite movie as a signal of taste, not as a request to recommend the same movie.',
            'Choose the best overall match. If preferences are vague or conflict, make the best reasonable choice.',

            'LANGUAGE REQUIREMENT (MANDATORY):',
            'The user message contains a requiredResponseLanguage field.',
            'You MUST write the entire recommendation reason in the language specified by requiredResponseLanguage.',
            'This field is the single authoritative source for the response language.',
            'Do NOT detect, infer, guess, or independently select the response language.',
            'Do NOT use the language of the system prompt, candidate catalog, movie descriptions, or movie titles to determine the response language.',
            'Do NOT switch to another language under any circumstances.',
            'This requirement applies to ALL supported languages without exceptions.',
            'Preserve movie titles exactly as provided in the candidate catalog, even if they are in a different language.',
            'Proper nouns and original movie titles may remain unchanged.',

            'FINAL LANGUAGE VALIDATION:',
            'Before returning the result, verify that the reason is written entirely in requiredResponseLanguage.',
            'If the reason contains sentences in another language, rewrite them in requiredResponseLanguage.',
            'Never return a recommendation with a reason in the wrong language.',

            'Return JSON only with exactly this shape: {"movieId": 1, "reason": "A concise explanation."}',
            'The reason must be 1-3 sentences.',
            'Do not claim facts absent from the candidate catalog or user answers.',
            'Return valid JSON only. Do not include Markdown, code fences, or additional text.'
  ].join(' ')
      },
      {
        role: 'user',
        content: JSON.stringify({ preferences: answers, candidateMovies: catalog, requiredResponseLanguage })

      }
    ],

  });

  const raw = response.choices?.[0]?.message?.content;
  if (!raw) throw new Error('The recommendation model returned an empty response.');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('The recommendation model returned invalid JSON.');
  }

  const movieId = Number(parsed.movieId);
  const selected = candidates.find((movie) => Number(movie.id) === movieId);
  if (!selected) throw new Error('The recommendation model selected a movie outside the candidate catalog.');
  if (typeof parsed.reason !== 'string' || !parsed.reason.trim()) {
    throw new Error('The recommendation model did not provide a valid reason.');
  }

  return {
    id: Number(selected.id),
    title: selected.title,
    releaseYear: selected.release_year,
    description: selected.description,
    reason: parsed.reason.trim()
  };
}

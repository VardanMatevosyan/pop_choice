const quizForm = document.getElementById('quiz-form');
const resultView = document.getElementById('result-view');
const submitBtn = document.getElementById('submit-btn');
const resetBtn = document.getElementById('reset-btn');
const movieTitleEl = document.getElementById('movie-title');
const movieDescEl = document.getElementById('movie-desc');

let originalButtonText = submitBtn.textContent;

quizForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const answers = {
    favorite: document.getElementById('fav-movie').value.trim(),
    era: document.getElementById('era').value.trim(),
    vibe: document.getElementById('vibe').value.trim()
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Finding your movie...';

  try {
    const response = await fetch('/api/movies/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(answers)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not get a recommendation.');

    movieTitleEl.textContent = `${data.recommendation.title} (${data.recommendation.releaseYear ?? 'Year unknown'})`;
    movieDescEl.textContent = data.recommendation.reason;
    quizForm.classList.add('hidden');
    resultView.classList.remove('hidden');
  } catch (error) {
    window.alert(error.message || 'An unexpected error occurred.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalButtonText;
  }
});

resetBtn.addEventListener('click', () => {
  quizForm.reset();
  resultView.classList.add('hidden');
  quizForm.classList.remove('hidden');
});

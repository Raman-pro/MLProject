import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ColdStart() {
  const [movies, setMovies] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { username } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('http://localhost:8000/cold_start_movies')
      .then(res => res.json())
      .then(data => {
        setMovies(data.movies);
        setLoading(false);
      });
  }, []);

  const toggleSelect = (id) => {
    const newSet = new Set(selected);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelected(newSet);
  };

  const handleSubmit = async () => {
    if (selected.size === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:8000/submit_cold_start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          liked_movie_ids: Array.from(selected)
        })
      });
      if (res.ok) {
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader loader-lg"></div>
      </div>
    );
  }

  return (
    <div className="layout">
      <div style={{ textAlign: 'center', marginBottom: '3rem', animation: 'fadeIn 0.5s' }}>
        <h1 className="section-title" style={{ justifyContent: 'center', fontSize: '2.5rem' }}>
          Select 3 or more movies you like
        </h1>
        <p className="text-muted">This helps us tailor your perfect recommendations.</p>
      </div>

      <div className="movie-grid">
        {movies.map(movie => (
          <div 
            key={movie.movieId} 
            className={`movie-card ${selected.has(movie.movieId) ? 'selected' : ''}`}
            onClick={() => toggleSelect(movie.movieId)}
          >
            <div>
              <div className="movie-title">{movie.title}</div>
              <div className="movie-genre">{movie.genres.replace(/\|/g, ', ')}</div>
            </div>
          </div>
        ))}
      </div>

      {selected.size > 0 && (
        <div style={{ position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', zIndex: 100 }}>
          <button 
            className="btn-primary" 
            style={{ padding: '1rem 3rem', boxShadow: '0 10px 30px rgba(225, 29, 72, 0.4)', borderRadius: '50px' }}
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Generating Magic...' : `Continue with ${selected.size} picks`}
          </button>
        </div>
      )}
    </div>
  );
}

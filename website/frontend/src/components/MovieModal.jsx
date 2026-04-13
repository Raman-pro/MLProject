import { useState, useEffect } from 'react';
import { X, PlayCircle } from 'lucide-react';
import MovieCard from './MovieCard';

export default function MovieModal({ movie, onClose }) {
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`http://localhost:8000/movie/${movie.movieId}/related`)
      .then(res => res.json())
      .then(data => {
        setRelated(data.related);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
      
    // Prevent scrolling behind modal
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, [movie]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>
          <X size={20} />
        </button>
        
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '2rem' }}>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', fontWeight: 700 }}>{movie.title}</h2>
              <div style={{ color: 'var(--accent)', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                {movie.genres.replace(/\|/g, ' • ')}
              </div>
              <p className="text-muted" style={{ lineHeight: 1.6 }}>
                An amazing movie matching your interests perfectly. Based on distance metrics computed from deep feature sets.
              </p>
              
              <button className="btn-primary" style={{ width: 'auto', padding: '0.75rem 2rem', marginTop: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '50px' }}>
                <PlayCircle size={20} /> Start Watching
              </button>
            </div>
          </div>
        </div>
        
        <div className="modal-body">
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
            Top 10 Similar Movies You Might Enjoy
          </h3>
          
          {loading ? (
            <div className="loader-container" style={{ minHeight: '200px' }}>
              <div className="loader"></div>
            </div>
          ) : (
            <div className="movie-grid" style={{ paddingTop: '0.5rem' }}>
              {related.map(rMovie => (
                <MovieCard key={rMovie.movieId} movie={rMovie} onClick={() => {}} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

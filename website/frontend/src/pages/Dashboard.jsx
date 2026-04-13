import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';
import { useAuth } from '../context/AuthContext';
import { Sparkles } from 'lucide-react';

export default function Dashboard() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const { username } = useAuth();

  const fetchRecommendations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/recommendations?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      setRecommendations(data.recommendations || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar onLikeMovie={fetchRecommendations} onMovieSelect={setSelectedMovie} />
      
      <main className="layout" style={{ flex: 1 }}>
        <h1 className="section-title" style={{ marginTop: '1rem', fontSize: '2rem' }}>
          <Sparkles color="var(--accent)" /> Recommended For You
        </h1>
        <p className="text-muted" style={{ marginBottom: '2rem' }}>
          Based on your previous likes and deep feature analysis. Updated live.
        </p>

        {loading ? (
          <div className="loader-container">
            <div className="loader loader-lg"></div>
          </div>
        ) : (
          <div className="movie-grid">
            {recommendations.map((movie, idx) => (
              <div key={movie.movieId} style={{ animation: `slideUp 0.4s ease ${idx * 0.05}s both` }}>
                <MovieCard 
                  movie={movie} 
                  onClick={() => setSelectedMovie(movie)} 
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {selectedMovie && (
        <MovieModal 
          movie={selectedMovie} 
          onClose={() => setSelectedMovie(null)} 
        />
      )}
    </div>
  );
}

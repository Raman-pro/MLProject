import { useState, useEffect, useRef } from 'react';
import { Search, Popcorn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onLikeMovie, onMovieSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);
  const { username, logout } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    
    const debounceId = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:8000/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results);
        setShowDropdown(true);
      } catch(e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceId);
  }, [query]);

  const handleLike = async (movieId, e) => {
    e.stopPropagation();
    try {
      await fetch('http://localhost:8000/like_movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, movie_id: movieId })
      });
      // Inform parent to refresh recommendations
      if (onLikeMovie) onLikeMovie();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Popcorn color="var(--accent)" />
        <span>Roll No. 11,12,17 ml project</span>
      </div>
      
      <div className="search-bar" ref={searchRef}>
        <Search className="search-icon" />
        <input 
          type="text" 
          className="search-input"
          placeholder="Search movies to like..." 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if(results.length > 0) setShowDropdown(true) }}
        />
        
        {showDropdown && results.length > 0 && (
          <div className="search-results">
            {results.map(r => (
              <div 
                key={r.movieId} 
                className="search-result-item"
                onClick={() => {
                  if(onMovieSelect) onMovieSelect(r);
                  setShowDropdown(false);
                }}
                style={{ cursor: 'pointer' }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{r.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {r.genres.replace(/\|/g, ', ')}
                  </div>
                </div>
                <button 
                  className="btn-like" 
                  onClick={(e) => handleLike(r.movieId, e)}
                >
                  Like
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ color: 'var(--text-muted)' }}>{username}</span>
        <button 
          onClick={logout} 
          style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', opacity: 0.7 }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

export default function MovieCard({ movie, onClick }) {
  // We don't have posters, so let's make a beautiful typographic card
  return (
    <div className="movie-card" onClick={onClick}>
      <div>
        <div className="movie-title">{movie.title}</div>
        <div className="movie-genre">{movie.genres.replace(/\|/g, ', ')}</div>
      </div>
    </div>
  );
}

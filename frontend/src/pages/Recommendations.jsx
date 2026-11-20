
import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Recommendations() {
    const [movies, setMovies] = useState([]);
    const [albums, setAlbums] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadRecommendations() {
            try {
                const data = await api("/recommendations/movies");
                setMovies(data);

                const albumData = await api("/recommendations/albums");
                setAlbums(albumData);
                
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        loadRecommendations();
    }, []);

    async function markAsWatched(titleId) {
    try {
        await api("/recommendations/watched", {
            method: "POST",
            body: JSON.stringify({ titleId })
        });

        setMovies(prevMovies =>
            prevMovies.filter(movie => movie.id !== titleId)
        );

    } catch (err) {
        setError(err.message);
    }
}
   

    if (loading) {
        return <p>Finding movies you'll love...</p>;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
    <div className="page">

        <h2>Recommended Movies</h2>

        <p className="muted">
            Movies selected based on your review history.
        </p>

        {movies.length === 0 ? (
            <p>No movie recommendations available yet.</p>
        ) : (
            <div className="recommendations-grid">
                {movies.map((movie, index) => (
                    <div key={movie.id} className="recommendation-card">

                        {movie.poster_url && (
                            <img
                                src={movie.poster_url}
                                alt={movie.name}
                                width="150"
                            />
                        )}

                        <h3>{index + 1}. {movie.name}</h3>
                        <p>{movie.year}</p>

                        <button
                            className="btn"
                            onClick={() => markAsWatched(movie.id)}
                        >
                            Mark as Watched
                        </button>

                    </div>
                ))}
            </div>
        )}

        <h2>Recommended Albums</h2>

        {albums.length === 0 ? (
            <p>No album recommendations available yet.</p>
        ) : (
            <div className="recommendations-grid">
                {albums.map((album, index) => (
                    <div key={album.id} className="recommendation-card">

                        {album.poster_url && (
                            <img
                                src={album.poster_url}
                                alt={album.name}
                                width="150"
                            />
                        )}

                        <h3>{index + 1}. {album.name}</h3>
                        <p>{album.artist}</p>
                        <p>{album.year || "Year unknown"}</p>

                    </div>
                ))}
            </div>
        )}

    </div>
);
}
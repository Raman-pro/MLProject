from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
import pickle
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(os.path.dirname(BASE_DIR), "data_preprocessing")

print("Loading data...")

movie_embeddings = np.load(os.path.join(DATA_DIR, "movie_embeddings.npy"))

with open(os.path.join(DATA_DIR, "movie_catalog.pkl"), "rb") as f:
    movie_catalog = pickle.load(f)

genre_df = pd.read_csv(os.path.join(DATA_DIR, "movies.csv"))
genre_lookup = dict(zip(genre_df['movieId'], genre_df['genres']))

movie_df = pd.DataFrame({
    "movieId": [movie_catalog['movieId'][i] for i in range(len(movie_catalog['movieId']))],
    "title":   [movie_catalog['title'][i]   for i in range(len(movie_catalog['title']))],
})
movie_df['genres'] = movie_df['movieId'].map(genre_lookup).fillna("Unclassified")

print(f"Data loaded: {len(movie_df)} movies, embeddings {movie_embeddings.shape}")

movie_ids = movie_df['movieId'].values
movie_id_to_idx = {int(mid): i for i, mid in enumerate(movie_ids)}

norms = np.linalg.norm(movie_embeddings, axis=1, keepdims=True)
norms[norms == 0] = 1
movie_embeddings_normed = movie_embeddings / norms

EMBED_DIM = movie_embeddings.shape[1]

users: dict = {}

class UserLogin(BaseModel):
    username: str

class ColdStartSubmit(BaseModel):
    username: str
    liked_movie_ids: list[int]

class LikeMovie(BaseModel):
    username: str
    movie_id: int

def get_movie_dict(movie_id: int) -> dict | None:
    idx = movie_id_to_idx.get(movie_id)
    if idx is None:
        return None
    row = movie_df.iloc[idx]
    return {
        "movieId": int(row['movieId']),
        "title":   str(row['title']),
        "genres":  str(row['genres']),
    }


def _recalc_user_vector(username: str):
    """Recalculate user vector by averaging liked movies' embeddings."""
    liked_indices = [
        movie_id_to_idx[mid]
        for mid in users[username]['liked_movies']
        if mid in movie_id_to_idx
    ]
    if liked_indices:
        users[username]['vector'] = movie_embeddings[liked_indices].mean(axis=0)

@app.post("/register")
def register(data: UserLogin):
    username = data.username
    if username not in users:
        users[username] = {
            "vector": np.zeros(EMBED_DIM),
            "liked_movies": set(),
        }
    return {"message": "Success", "username": username}


POPULAR_MOVIE_IDS = [356, 318, 296, 593, 2571, 260, 480, 110, 589, 527, 2959, 1, 1196, 2858, 50, 47, 780, 150, 1198, 4993, 1210, 858, 457, 592, 5952, 2028, 7153, 588, 608, 2762, 380, 32, 364, 377, 1270, 3578, 4306, 1580, 590, 648, 344, 4226, 367, 6539, 58559, 595, 1214, 1036, 500, 165, 1265, 79132, 1197, 1704, 6377, 316, 1721, 1291, 2628, 153, 1136, 597, 1193, 293, 231, 3793, 10, 4886, 1089, 7361, 6874, 1240, 2329, 1221, 34, 1200, 1213, 8961, 1682, 541, 736, 4995, 5349, 1097, 733, 2683, 1206, 2716, 4973, 5445, 1073, 4963, 1527, 33794, 586, 587, 208, 5989, 1968, 5418]

@app.get("/cold_start_movies")
def cold_start_movies():
    """Return 30 famous movies for onboarding."""
    valid_popular_ids = [mid for mid in POPULAR_MOVIE_IDS if mid in movie_id_to_idx]
    
    if len(valid_popular_ids) > 30:
        sample_ids = np.random.choice(valid_popular_ids, 30, replace=False)
    else:
        sample_ids = valid_popular_ids
        
    result = []
    for mid in sample_ids:
        movie = get_movie_dict(int(mid))
        if movie:
            result.append(movie)
            
    return {"movies": result}


@app.post("/submit_cold_start")
def submit_cold_start(data: ColdStartSubmit):
    username = data.username
    if username not in users:
        users[username] = {
            "vector": np.zeros(EMBED_DIM),
            "liked_movies": set(),
        }

    users[username]['liked_movies'].update(data.liked_movie_ids)
    _recalc_user_vector(username)
    return {"message": "Cold start submitted successfully"}


@app.get("/recommendations")
def recommendations(username: str):
    if username not in users:
        users[username] = {
            "vector": np.zeros(EMBED_DIM),
            "liked_movies": set(),
        }

    user_vector = users[username]['vector']
    user_norm = np.linalg.norm(user_vector)

    if user_norm == 0:
        sample = movie_df[movie_df['genres'] != 'Unclassified'].sample(n=20)
        recs = []
        for _, row in sample.iterrows():
            recs.append({
                "movieId": int(row['movieId']),
                "title":   str(row['title']),
                "genres":  str(row['genres']),
            })
        return {"recommendations": recs}

    user_vector_normed = user_vector / user_norm
    scores = np.dot(movie_embeddings_normed, user_vector_normed)

    liked_movies = users[username]['liked_movies']
    top_indices = np.argsort(scores)[::-1]

    recommended = []
    for idx in top_indices:
        m_id = int(movie_ids[idx])
        if m_id not in liked_movies:
            movie = get_movie_dict(m_id)
            if movie:
                recommended.append(movie)
        if len(recommended) >= 20:
            break

    return {"recommendations": recommended}


@app.get("/movie/{movie_id}/related")
def related_movies(movie_id: int):
    idx = movie_id_to_idx.get(movie_id)
    if idx is None:
        raise HTTPException(status_code=404, detail="Movie not found")

    target_vector = movie_embeddings_normed[idx]
    scores = np.dot(movie_embeddings_normed, target_vector)
    top_indices = np.argsort(scores)[::-1]

    related = []
    for i in top_indices:
        rel_id = int(movie_ids[i])
        if rel_id != movie_id:
            movie = get_movie_dict(rel_id)
            if movie:
                related.append(movie)
        if len(related) >= 10:
            break

    return {"related": related}


@app.get("/search")
def search(q: str):
    q = q.lower()
    matches = movie_df[movie_df['title'].str.lower().str.contains(q, na=False)].head(20)
    result = []
    for _, row in matches.iterrows():
        result.append({
            "movieId": int(row['movieId']),
            "title":   str(row['title']),
            "genres":  str(row['genres']),
        })
    return {"results": result}


@app.post("/like_movie")
def like_movie(data: LikeMovie):
    username = data.username
    movie_id = data.movie_id
    if username not in users:
        users[username] = {
            "vector": np.zeros(EMBED_DIM),
            "liked_movies": set(),
        }

    users[username]['liked_movies'].add(movie_id)
    _recalc_user_vector(username)
    return {"message": "Movie liked"}

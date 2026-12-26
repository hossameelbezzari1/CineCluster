"""Constructs a user preference vector from favorites, positive ratings & history and computes cosine similarity."""
from typing import Dict, Any, List
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session

from app.Models.Movie import Movie
from app.Models.MovieCluster import MovieCluster
from app.Models.MovieMetadata import MovieMetadata
from app.Models.UserFavorite import UserFavorite
from app.Models.UserRating import UserRating
from app.Models.UserHistory import UserHistory
from app.Services.PreprocessingService import PreprocessingService
from app.Services.ModelPublishingService import ModelPublishingService
from app.Services.CollectionService import enrich_movie_dict


class PersonalizedRecommendationService:
    @staticmethod
    def for_user(db: Session, user_id: int, top_k: int = 12) -> Dict[str, Any]:
        fav_rows = db.query(UserFavorite).filter(UserFavorite.user_id == user_id).all()
        rating_rows = db.query(UserRating).filter(UserRating.user_id == user_id).all()
        hist_rows = (
            db.query(UserHistory)
            .filter(UserHistory.user_id == user_id)
            .order_by(UserHistory.created_at.desc())
            .limit(20)
            .all()
        )

        # Build weighted movie signal: favorites (+2.0), positive ratings (+rating/2), recent views (+0.5)
        weights_by_mid: Dict[int, float] = {}
        anchor_mids: List[int] = []
        excluded_mids: set[int] = set()

        for f in fav_rows:
            weights_by_mid[f.movie_id] = weights_by_mid.get(f.movie_id, 0.0) + 2.0
            anchor_mids.append(f.movie_id)
            excluded_mids.add(f.movie_id)

        for r in rating_rows:
            excluded_mids.add(r.movie_id)
            if r.rating >= 3.5:
                weights_by_mid[r.movie_id] = weights_by_mid.get(r.movie_id, 0.0) + (r.rating / 2.0)
                anchor_mids.append(r.movie_id)

        for h in hist_rows:
            if h.movie_id not in weights_by_mid:
                weights_by_mid[h.movie_id] = 0.5

        df, X, _, _ = PreprocessingService.build_feature_matrix(db)
        if df.empty:
            return {"mode": "empty", "basis": [], "recommendations": []}

        run = ModelPublishingService.get_published_run(db)
        cluster_map: Dict[int, int] = {}
        if run:
            assigns = db.query(MovieCluster).filter(MovieCluster.training_run_id == run.id).all()
            cluster_map = {a.movie_id: a.cluster_label for a in assigns}

        movies_all = {m.movie_id: m for m in db.query(Movie).all()}
        metas_all = {m.movie_id: m for m in db.query(MovieMetadata).all()}

        # Fallback for new users without signals
        if not weights_by_mid:
            fallback_movies = (
                db.query(Movie)
                .order_by(Movie.avg_rating.desc(), Movie.rating_count.desc())
                .limit(top_k)
                .all()
            )
            return {
                "mode": "fallback_popular",
                "message": "Aucun historique détecté : affichage des films les plus populaires et mieux notés.",
                "basis": [],
                "recommendations": [
                    {
                        **enrich_movie_dict(m, metas_all.get(m.movie_id), cluster_map.get(m.movie_id)),
                        "cosine_similarity": None,
                        "similarity_pct": None,
                        "reason": "Sélection populaire & très bien notée (démarrage à froid)",
                    }
                    for m in fallback_movies
                ],
            }

        mid_to_idx = {int(row["movieId"]): idx for idx, row in df.iterrows()}
        pref_vec = np.zeros((1, X.shape[1]), dtype=float)
        total_w = 0.0
        anchor_details = []

        for mid, w in weights_by_mid.items():
            idx = mid_to_idx.get(mid)
            if idx is not None:
                pref_vec += w * X[idx : idx + 1]
                total_w += w
                m_obj = movies_all.get(mid)
                if m_obj and mid in anchor_mids:
                    anchor_details.append({"movie_id": mid, "title": m_obj.clean_title, "genres": m_obj.to_dict()["genres"]})

        if total_w > 0:
            pref_vec /= total_w

        sims = cosine_similarity(pref_vec, X)[0]
        ranked = np.argsort(-sims)

        anchor_clusters = {cluster_map.get(mid) for mid in anchor_mids if cluster_map.get(mid) is not None}
        primary_anchor = anchor_details[0] if anchor_details else None

        recs = []
        for idx in ranked:
            mid = int(df.iloc[idx]["movieId"])
            if mid in excluded_mids:
                continue
            m_obj = movies_all.get(mid)
            if not m_obj:
                continue
            c_label = cluster_map.get(mid)
            same_col = c_label is not None and c_label in anchor_clusters
            sim_val = float(sims[idx])

            reasons = []
            if primary_anchor:
                reasons.append(f"Parce que vous avez aimé {primary_anchor['title']}")
            if same_col:
                reasons.append(f"Même collection IA (Cluster #{c_label})")
            if not reasons:
                reasons.append("Caractéristiques similaires à votre historique")

            recs.append({
                **enrich_movie_dict(m_obj, metas_all.get(mid), c_label),
                "cosine_similarity": round(sim_val, 4),
                "similarity_pct": round(max(0.0, sim_val) * 100, 1),
                "same_cluster": same_col,
                "reason": " · ".join(reasons),
            })
            if len(recs) >= top_k:
                break

        return {
            "mode": "personalized_vector",
            "message": "Recommandations calculées par similarité cosinus sur votre vecteur de préférences.",
            "basis": anchor_details[:5],
            "recommendations": recs,
        }

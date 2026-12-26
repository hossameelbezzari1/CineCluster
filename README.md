# CineCluster — Plateforme de Découverte Cinéma IA & ML Studio (ML26-B18)

## 1. Présentation du projet

**Regroupement de films selon leurs caractéristiques (Apprentissage non supervisé) & Plateforme de découverte inspirée de Netflix**

**ID :** ML26-B18 — **Niveau :** ★★☆ Intermédiaire

**CineCluster** (aussi connu sous le nom *MovieCluster*) est une application web complète qui combine deux espaces complémentaires partageant le même backend **FastAPI**, la même base **SQLite** et le même pipeline **Machine Learning** :

1. **CineCluster — Discover (Interface Publique)** : plateforme de découverte cinéma au thème sombre cinématique (`#0B0B0F` / `#E50914`), proposant une bannière Hero, des carrousels horizontaux dynamiques, une recherche rapide (`Ctrl+K`), des fiches films enrichies (TMDB optionnel), des **collections générées dynamiquement par le modèle de clustering publié**, un centre de recommandations (par titre ou par vecteur de préférences utilisateur), ainsi que Ma Liste, Favoris, Notes personnelles et Historique.
2. **CineCluster — ML Studio (`/admin`, protégé RBAC)** : espace scientifique d'administration pour importer des datasets MovieLens, calibrer le prétraitement (`MultiLabelBinarizer` + `StandardScaler`), explorer la réduction de dimension (**TruncatedSVD** & **t-SNE**), entraîner et comparer **K-Means**, **Agglomératif** et **DBSCAN**, **publier le modèle retenu sur Discover**, synchroniser l'API **TMDB** et gérer les utilisateurs.

---

## 2. Fiche technique

| Élément | Détails |
| --- | --- |
| **Données** | MovieLens (GroupLens) — `movies.csv`, `ratings.csv`, `tags.csv`, `links.csv` |
| **Enrichissement** | TMDB API (optionnel via `TMDB_API_KEY` : affiches, backdrops, synopsis, casting, bandes-annonces, durées réelles) |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, SQLAlchemy 2 (SQLite), Pydantic, Jinja2, architecture MVC inspirée de Laravel |
| **Machine Learning** | Pandas, NumPy, SciPy, Scikit-learn (`MultiLabelBinarizer`, `StandardScaler`, `TruncatedSVD`, `TSNE`, `KMeans`, `AgglomerativeClustering`, `DBSCAN`, `silhouette_score`, `cosine_similarity`), Matplotlib, Seaborn |
| **Frontend** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, React Router v7, Lucide React Icons |
| **Sécurité** | Hachage de mots de passe `scrypt` (sel aléatoire), jetons signés HMAC-SHA256 (Bearer + Cookie `HttpOnly`), RBAC backend (`user` / `admin`) |
| **Tests & Notebook** | Pytest, HTTPX, `notebooks/MovieCluster.ipynb` |

---

## 3. Architecture & Diagrammes Mermaid

### 3.1. Architecture Globale (Discover + ML Studio + FastAPI MVC)

```mermaid
flowchart TD
    User["Utilisateur / Admin (Navigateur)"]

    subgraph Frontend["Frontend SPA — React 19 + TypeScript + Tailwind v4"]
        AuthCtx["AuthContext (Auth + Toasts)"]
        Discover["DiscoverLayout (/ , /browse , /search , /collections , /movies/:id , /my-list...)"]
        Admin["AdminLayout (/admin/* — rôle admin requis)"]
        AuthPages["Auth Pages (/login , /register , /forgot-password , /reset-password)"]
        AuthCtx --> Discover
        AuthCtx --> Admin
        AuthCtx --> AuthPages
    end

    subgraph Backend["Serveur FastAPI (main.py / bootstrap/app.py)"]
        RWeb["routes/web.py (Sert app.html + assets Vite)"]
        RDisc["routes/discover.py (/api/discover/*)"]
        RAuth["routes/auth.py (/api/auth/*)"]
        RUser["routes/user.py (/api/user/* — auth requis)"]
        RAdmin["routes/admin.py (/api/admin/* — admin RBAC)"]
        RApi["routes/api.py (/api/* — compatibilité ML)"]
    end

    subgraph Services["Couche Services & Machine Learning"]
        Svc["Discover, Collection, PersonalizedRec, ModelPublishing, TMDB, Auth, UserActivity, Dataset, Clustering, Evaluation"]
        ML["MultiLabelBinarizer · StandardScaler · TruncatedSVD · t-SNE · KMeans · Agglomerative · DBSCAN · CosineSimilarity"]
        Svc --> ML
    end

    DB[("SQLite — storage/app/moviecluster.db")]
    TMDB["TMDB API (optionnel via .env)"]

    User --> RWeb --> Frontend
    Discover --> RDisc
    Discover --> RUser
    AuthPages --> RAuth
    Admin --> RAdmin
    RDisc & RAuth & RUser & RAdmin & RApi --> Svc
    Svc --> DB
    Svc -.->|"Sync par lot"| TMDB
```

### 3.2. Pipeline Machine Learning & Publication

```mermaid
flowchart LR
    CSV["CSVs MovieLens\n(movies, ratings, tags, links)"] --> Clean["Nettoyage & Agrégation\n(Cleaner + DatasetService)"]
    Clean --> Enc["MultiLabelBinarizer\n(genres × genre_weight)"]
    Clean --> Scale["StandardScaler\n(note, log_pop, durée, année)"]
    Enc & Scale --> Mat["Matrice X\n(n_films × n_features)"]

    Mat --> SVD["TruncatedSVD\n(k composantes)"]
    SVD --> TSNE["t-SNE 2D\n(visualisation)"]
    SVD --> Algos["K-Means / Agglomerative / DBSCAN"]
    Algos --> Eval["Évaluation\n(Silhouette · Davies-Bouldin\nCalinski-Harabasz · Elbow)"]
    Eval --> Pub["ModelPublishingService\n(published_models)"]
    Pub --> Cols["Collections IA publiques\n(/collections)"]

    Mat --> Cos["Similarité Cosinus\n(Titre & Vecteur Utilisateur)"]
    Cos --> Recs["Centre de Recommandations\n(/recommendations)"]
```

### 3.3. Schéma de la base de données (ER Diagram)

```mermaid
erDiagram
    DATASETS ||--o{ MOVIES : "contient"
    MOVIES ||--o{ RATINGS : "reçoit (MovieLens)"
    MOVIES ||--o{ TAGS : "possède"
    MOVIES }o--o{ GENRES : "movie_genres"
    MOVIES ||--o| MOVIE_METADATA : "enrichi par TMDB"
    MOVIES ||--o{ MOVIE_CLUSTERS : "est assigné à"
    TRAINING_RUNS ||--o{ MOVIE_CLUSTERS : "génère"
    TRAINING_RUNS ||--o{ PUBLISHED_MODELS : "publié via"
    USERS ||--o{ USER_FAVORITES : "aime"
    USERS ||--o{ USER_WATCHLISTS : "sauvegarde"
    USERS ||--o{ USER_RATINGS : "note (personnel)"
    USERS ||--o{ USER_HISTORY : "consulte"
    USERS ||--o| USER_PREFERENCES : "configure"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
        bool is_active
    }

    MOVIES {
        int id PK
        int movie_id UK
        string title
        int release_year
        float avg_rating
        int rating_count
        int duration_min
    }

    MOVIE_METADATA {
        int id PK
        int movie_id FK
        string tmdb_id
        string poster_path
        string backdrop_path
        int runtime
        string runtime_source
        string trailer_key
    }

    TRAINING_RUNS {
        int id PK
        string name
        string algorithm
        int n_clusters
        float silhouette_score
        float davies_bouldin_score
        float calinski_harabasz_score
    }

    PUBLISHED_MODELS {
        int id PK
        int training_run_id FK
        int published_by FK
        bool is_active
    }
```

### 3.4. Carte de Navigation & Flux API

```mermaid
flowchart LR
    subgraph Public["Discover (Public)"]
        D1["/ Accueil"]
        D2["/browse Explorer"]
        D3["/search Recherche & Ctrl+K"]
        D4["/movies/:id Fiche Film"]
        D5["/collections Collections IA"]
        D6["/recommendations Recommandations"]
    end

    subgraph Account["Compte Utilisateur"]
        U1["/my-list · /favorites · /ratings · /history"]
        U2["/profile · /settings"]
        U3["/login · /register · /forgot-password"]
    end

    subgraph Studio["ML Studio (/admin — RBAC)"]
        A1["/admin Dashboard"]
        A2["/admin/preprocessing · /reduction"]
        A3["/admin/clustering · /evaluation"]
        A4["/admin/models Publication"]
        A5["/admin/integrations/tmdb · /users"]
    end

    Public -->|"GET /api/discover/*"| API["FastAPI Backend"]
    Account -->|"POST/GET/PUT/DELETE /api/auth & /api/user"| API
    Studio -->|"Protégé require_admin /api/admin/*"| API
```

---

## 4. Structure du projet

```text
CineCluster/
├── app/
│   ├── Http/
│   │   ├── Controllers/           # Contrôleurs ML (Dashboard, Movie, Dataset, Preprocessing, Reduction, Clustering, Evaluation, Recommendation)
│   │   ├── Middleware/            # cors.py, auth.py (get_current_user, require_admin)
│   │   └── Requests/              # Validation Pydantic (ImportDatasetRequest, TrainModelRequest)
│   ├── MachineLearning/
│   │   ├── Algorithms/            # KMeans.py, Agglomerative.py, DBSCAN.py
│   │   ├── Metrics/               # Silhouette.py (Silhouette, Davies-Bouldin, Calinski-Harabasz)
│   │   ├── Preprocessing/         # Cleaner.py, Encoder.py, Scaler.py
│   │   └── Reduction/             # SVD.py, TSNE.py
│   ├── Models/                    # 16 modèles SQLAlchemy (Movie, Genre, Rating, Tag, Dataset, TrainingRun, MovieCluster, User, MovieMetadata, UserFavorite, UserWatchlist, UserRating, UserHistory, UserPreference, PublishedModel, IntegrationSyncRun)
│   ├── Providers/                 # AppServiceProvider.py (initialisation auto DB, dataset, runs, publication, comptes démo)
│   └── Services/                  # DatasetService, MovieService, PreprocessingService, ReductionService, ClusteringService, EvaluationService, RecommendationService, PersonalizedRecommendationService, CollectionService, ModelPublishingService, TMDBService, DiscoverService, AuthService, UserActivityService
├── bootstrap/app.py               # Factory FastAPI create_app(), lifespan, montage des routeurs
├── config/                        # app.py, database.py, machine_learning.py, tmdb.py
├── database/                      # migrations/, seeders/MovieLensSeeder.py, factories/
├── resources/
│   ├── css/                       # app.css, cinecluster-theme.css, discover-theme.css
│   ├── js/
│   │   ├── components/            # ui/, charts/, clustering/, movies/ (MovieCard, PosterCard, MovieCarousel), shared/ (SearchModal)
│   │   ├── contexts/              # AuthContext.tsx (session + notifications toast)
│   │   ├── layouts/               # discover-layout.tsx, admin-layout.tsx
│   │   ├── pages/
│   │   │   ├── discover/          # index, browse, search, recommendations, movies/show, collections/(index, show)
│   │   │   ├── user/              # my-list, favorites, history, ratings, profile, settings
│   │   │   ├── auth/              # login, register, forgot-password, reset-password
│   │   │   ├── admin/             # models/index, integrations/tmdb, users/index, settings/index
│   │   │   └── (ML Studio pages)  # dashboard, movies/, datasets/, preprocessing/, reduction/, clustering/, evaluation/, recommendations/
│   │   └── app.tsx                # Routeur React global (Discover + Auth + /admin)
│   └── views/app.html             # Template Jinja2 hôte de la SPA
├── routes/                        # discover.py, auth.py, user.py, admin.py, api.py, web.py
├── storage/app/                   # datasets/*.csv, processed/features_snapshot.csv, moviecluster.db
├── notebooks/MovieCluster.ipynb   # Notebook scientifique complet
├── tests/                         # Feature/ (test_api.py, test_discover_and_auth.py) & Unit/ (test_ml_pipeline.py)
├── main.py                        # Point d'entrée Uvicorn/FastAPI
├── manage.py                      # CLI de gestion (seed, train, serve, reset)
└── .env.example                   # Modèle de configuration (.env)
```

---

## 5. Installation

### Prérequis
- **Python 3.11+** (environnement virtuel `.venv`)
- **Node.js 18+ / 22+** & **npm**

### Étapes (Windows PowerShell)

```powershell
# 1. Activer l'environnement virtuel existant
.\.venv\Scripts\Activate.ps1

# 2. Installer les dépendances Python
pip install -r requirements.txt

# 3. Configurer les variables d'environnement
Copy-Item .env.example .env

# 4. Installer les dépendances frontend et compiler le bundle Vite
npm install
npm run build
```

### Variables d'environnement principales (`.env`)

| Variable | Valeur par défaut | Rôle |
| --- | --- | --- |
| `APP_HOST` / `APP_PORT` | `127.0.0.1` / `8000` | Hôte et port du serveur FastAPI |
| `DATABASE_URL` | `sqlite:///./storage/app/moviecluster.db` | Chemin de la base SQLite |
| `SECRET_KEY` | *(à personnaliser)* | Clé secrète HMAC-SHA256 pour signer les jetons d'authentification |
| `TMDB_API_KEY` | *(vide / optionnel)* | Clé API TMDB pour synchroniser affiches, backdrops, casting, bandes-annonces et durées réelles |
| `ML_DEFAULT_N_CLUSTERS` | `6` | Nombre de clusters par défaut |
| `ML_DEFAULT_SVD_COMPONENTS` | `10` | Composantes TruncatedSVD par défaut |
| `ML_DEFAULT_TSNE_PERPLEXITY` | `30` | Perplexité t-SNE par défaut |

---

## 6. Utilisation (Usage)

### 6.1. Lancer l'application complète (Production / Intégré)

```powershell
.\.venv\Scripts\python.exe main.py
```

- **Plateforme Discover** : [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **ML Studio (Admin)** : [http://127.0.0.1:8000/admin](http://127.0.0.1:8000/admin)
- **Documentation Swagger API** : [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

**Initialisation automatique au démarrage (`AppServiceProvider.boot_application()`) :**
1. Crée les tables SQLite manquantes sans écraser les données existantes.
2. Charge le dataset MovieLens (`storage/app/datasets/`) si la base est vide.
3. Entraîne les 3 modèles baseline (**K-Means**, **Agglomératif Ward**, **DBSCAN**) et publie automatiquement le meilleur modèle.
4. Crée 2 comptes de démonstration :
   - **Admin (ML Studio)** : `admin@cinecluster.local` / `Admin123!`
   - **Utilisateur (Discover)** : `demo@cinecluster.local` / `Demo123!`

### 6.2. Lancer en mode Développement (Hot-Reload)

```powershell
# Terminal 1 — Backend FastAPI
.\.venv\Scripts\python.exe manage.py serve

# Terminal 2 — Frontend Vite (proxy /api -> http://127.0.0.1:8000)
npm run dev
```

Ouvrir **[http://localhost:5173](http://localhost:5173)**.

### 6.3. Commandes CLI (`manage.py`) & Tests

```powershell
.\.venv\Scripts\python.exe manage.py seed    # Régénérer et importer les CSV MovieLens
.\.venv\Scripts\python.exe manage.py train   # Entraîner K-Means, Agglomératif et DBSCAN
.\.venv\Scripts\python.exe manage.py serve   # Démarrer FastAPI avec rechargement auto
.\.venv\Scripts\python.exe manage.py reset   # Réinitialiser la base SQLite (⚠ supprime les données)
.\.venv\Scripts\python.exe -m pytest -v      # Lancer les tests unitaires & d'intégration (ML, API, Auth, RBAC)
npm run build                                # Vérification TypeScript (tsc --noEmit) + build Vite
```

---

## 7. Guide détaillé de chaque page

### A. CineCluster — Discover (Interface Publique)

- **Accueil (`/`)** : Bannière Hero cinématique (backdrop, note MovieLens, durée, synopsis, bouton bande-annonce YouTube si disponible, ajout à Ma Liste, lien films similaires) suivie de carrousels horizontaux : *Recommandé pour vous*, *Ma Liste*, *Continuer l'exploration*, *Collections générées par IA* (issues du modèle publié), *Populaires*, *Mieux notés*, *Sorties récentes* et *Pépites cachées*.
- **Explorer (`/browse`)** : Catalogue complet en grille responsive avec filtres synchronisés dans l'URL : recherche par titre, sélection **multi-genres**, année minimale, note minimale, filtre par collection IA, tri (popularité, note, année, durée, titre) et pagination.
- **Recherche (`/search` + modale `Ctrl+K`)** : Recherche debounced par titre, genre, réalisateur ou acteur (si TMDB synchronisé), suggestions de genres correspondants et historique des recherches récentes.
- **Fiche Film (`/movies/:movieId`)** : Backdrop plein écran, affiche, titre original, synopsis, note MovieLens & nombre de notes, durée avec badge transparent de source (`TMDB` vs `estimée`), genres, tags MovieLens, casting, bande-annonce, badge de collection IA, actions **Ma Liste**, **Favoris** et **Note personnelle (1–5 ★)**, puis deux sections dédiées : **Films similaires** (avec score réel de similarité cosinus clairement distingué d'une probabilité) et **Dans la même collection IA**.
- **Collections IA (`/collections` & `/collections/:clusterId`)** : Affiche toutes les familles générées dynamiquement par le modèle publié (nom automatique basé sur les genres dominants et statistiques, description, moyenne des notes/durées/popularité, exemples représentatifs) avec recherche et tri internes. Le bruit DBSCAN (`-1`) est traité séparément comme outliers.
- **Centre de Recommandations (`/recommendations`)** :
  - *Pour vous (Vecteur)* : construit un vecteur de préférences pondéré à partir des favoris, notes personnelles ≥ 3.5 et historique, calcule la similarité cosinus avec tout le catalogue et explique chaque suggestion (*« Parce que vous avez aimé ... »*, *« Même collection IA »*). Pour un nouvel utilisateur sans historique, un fallback populaire/mieux noté clairement identifié est affiché.
  - *À partir d'un film* : recherche d'un titre et calcul des Top-K voisins par similarité cosinus.
- **Espace Utilisateur (`/my-list`, `/favorites`, `/ratings`, `/history`, `/profile`, `/settings`)** : Gestion de la watchlist (tri par date/note/année), favoris, notes personnelles séparées du dataset MovieLens, historique d'exploration effaçable (sans prétendre que le film a été visionné), statistiques profil + genres préférés détectés, et mise à jour du compte/mot de passe.
- **Authentification (`/login`, `/register`, `/forgot-password`, `/reset-password`)** : Création de compte, connexion sécurisée (`scrypt` + token signé) et réinitialisation de mot de passe.

### B. CineCluster — ML Studio (`/admin`, protégé RBAC `admin`)

- **Tableau de bord (`/admin`)** : KPIs globaux, nuage de points interactif t-SNE/SVD, modèles récents et cartes des familles détectées.
- **Catalogue Admin (`/admin/movies` & `/admin/movies/:movieId`)** : Exploration des films MovieLens et de leurs clusters.
- **Datasets (`/admin/datasets` & `/admin/datasets/create`)** : Historique des imports, inspecteur `storage/app/datasets/`, réimportation/reseed local et upload multipart de CSV MovieLens.
- **Prétraitement (`/admin/preprocessing`)** : Curseurs interactifs pour pondérer les genres (`MultiLabelBinarizer`) vs les variables numériques (`StandardScaler`), barre de répartition de variance en direct, norme $L_2$ moyenne, distribution des genres et aperçu des vecteurs encodés.
- **Réduction de dimension (`/admin/reduction`)** : Réglage du nombre de composantes `TruncatedSVD` (2–18) et de la perplexité `t-SNE` (5–50), graphique de variance expliquée/cumulée, divergence KL et nuage de points 2D interactif.
- **Clustering (`/admin/clustering`, `/create`, `/:runId`)** : Historique des `TrainingRun`, formulaire d'entraînement pour **K-Means**, **Agglomératif** (`ward`/`complete`/`average`) et **DBSCAN** (`eps`, `min_samples`), et inspection détaillée des clusters + métriques.
- **Évaluation (`/admin/evaluation`)** : Bannière du meilleur modèle, tableau comparatif (**Silhouette ↑**, **Davies-Bouldin ↓**, **Calinski-Harabasz ↑**), courbes **Elbow** et **Silhouette ($k=2..10$)** et évaluation qualitative.
- **Publication des Modèles (`/admin/models`)** : Visualiser le modèle actif sur Discover, publier un autre modèle entraîné ou dépublier le modèle courant sans écraser automatiquement la production à chaque nouvel entraînement.
- **Labo Recommandations (`/admin/recommendations`)** : Outil scientifique de test des voisins par similarité cosinus.
- **Intégration TMDB (`/admin/integrations/tmdb`)** : Statut de la clé API, couverture affiches/backdrops/durées réelles, synchronisation par lot (`20`/`40`/`100` films) et historique des synchronisations.
- **Utilisateurs & Paramètres (`/admin/users`, `/admin/settings`)** : Recherche utilisateurs, gestion des rôles (`user`/`admin`), activation/suspension de comptes et affichage des paramètres ML actifs.

---

## 8. Référence des API REST

### Public Discover (`routes/discover.py`)
| Méthode | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/discover/home` | Hero, carrousels, collections IA publiées et recommandations personnalisées (si connecté) |
| `GET` | `/api/discover/movies` | Catalogue filtrable (titre, multi-genres, année, note, durée, cluster, tri, pagination) |
| `GET` | `/api/discover/movies/{movie_id}` | Fiche complète, métadonnées TMDB, état utilisateur, films similaires et même cluster |
| `GET` | `/api/discover/search` | Recherche par titre, genre, réalisateur et casting |
| `GET` | `/api/discover/collections` | Liste des collections IA du modèle publié + bruit DBSCAN séparé |
| `GET` | `/api/discover/collections/{cluster_id}` | Détails, films filtrables/triables et collections liées |
| `GET` | `/api/discover/recommendations` | Top-K films voisins par similarité cosinus (`title` ou `movie_id`) |
| `GET` | `/api/discover/genres` | Liste des genres disponibles |

### Authentification (`routes/auth.py`) & Utilisateur (`routes/user.py`)
| Méthode | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` · `/login` · `/logout` | Inscription, connexion (JWT + cookie `HttpOnly`) et déconnexion |
| `POST` | `/api/auth/forgot-password` · `/reset-password` | Demande et exécution de réinitialisation de mot de passe |
| `GET` | `/api/auth/me` | Profil de l'utilisateur authentifié |
| `GET/POST/DELETE` | `/api/user/watchlist` · `/watchlist/{movie_id}` | Gestion de Ma Liste |
| `GET/POST/DELETE` | `/api/user/favorites` · `/favorites/{movie_id}` | Gestion des Favoris |
| `GET/PUT/DELETE` | `/api/user/ratings` · `/ratings/{movie_id}` | Notes personnelles (1–5 ★, séparées de MovieLens) |
| `GET/DELETE` | `/api/user/history` · `/history/{history_id}` | Historique d'exploration |
| `GET` | `/api/user/recommendations` | Recommandations personnalisées (vecteur de préférences + similarité cosinus) |
| `GET/PUT` | `/api/user/profile` · `/preferences` | Profil, statistiques, préférences et changement de mot de passe |

### Administration RBAC (`routes/admin.py` — rôle `admin` requis)
| Méthode | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard` | KPIs ML + modèle publié + couverture TMDB |
| `GET/PUT/DELETE` | `/api/admin/movies` · `/movies/{movie_id}` | Gestion et édition des films & métadonnées |
| `GET/POST` | `/api/admin/datasets` · `/import` · `/upload` | Gestion et import des CSV MovieLens |
| `GET` | `/api/admin/preprocessing` · `/reduction` · `/evaluation` | Pipeline scientifique ML |
| `GET/POST/DELETE` | `/api/admin/clustering` · `/train` · `/{run_id}` | Entraînement et gestion des runs |
| `GET/POST` | `/api/admin/models` · `/{run_id}/publish` · `/unpublish` | Publication du modèle sur Discover |
| `GET/POST` | `/api/admin/integrations/tmdb/status` · `/sync` | Statut et synchronisation TMDB par lot |
| `GET/PUT` | `/api/admin/users` · `/users/{user_id}` | Gestion des utilisateurs et rôles |
| `GET` | `/api/admin/settings` | Paramètres ML et état des intégrations |

> Tous les endpoints ML originaux de `routes/api.py` (`/api/dashboard`, `/api/movies`, `/api/clustering`, etc.) restent également préservés pour la rétrocompatibilité.

---

## 9. Source des données & Attributions

- **MovieLens** — GroupLens Research, University of Minnesota. F. Maxwell Harper & Joseph A. Konstan (2015), *The MovieLens Datasets: History and Context*. [DOI: 10.1145/2827872](https://doi.org/10.1145/2827872).
- **TMDB** — Ce produit utilise l'API TMDB pour l'enrichissement optionnel des métadonnées, mais n'est ni approuvé ni certifié par TMDB.

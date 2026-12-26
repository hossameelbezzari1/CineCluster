# CineCluster (MovieCluster) — ML26-B18

## 1. Présentation du projet

**Regroupement de films selon leurs caractéristiques (Apprentissage non supervisé)**

**ID :** ML26-B18 — **Niveau :** ★★☆ Intermédiaire

Les plateformes de streaming organisent d'immenses catalogues. **CineCluster** est une application web complète qui segmente des films selon leurs **genres multiples**, **notes moyennes**, **popularité** (nombre de notes), **durée** et **année de sortie**, afin de faire émerger des familles de films cohérentes et de recommander des films voisins.

L'application combine un **backend FastAPI (Python)** organisé selon une architecture **MVC inspirée de Laravel** (Controllers, Models, Services, Providers, Routes) et un **frontend SPA React 19 + TypeScript + Tailwind CSS v4** compilé via **Vite**.

### Objectifs fonctionnels

- **Encoder les genres multiples** (`MultiLabelBinarizer`) et standardiser les variables numériques (`StandardScaler`) avec pondération ajustable.
- **Réduire la dimension** linéairement avec **TruncatedSVD** puis projeter en 2D non-linéaire avec **t-SNE**.
- **Segmenter le catalogue** avec trois algorithmes : **K-Means**, **Clustering Agglomératif (hiérarchique)** et **DBSCAN**.
- **Évaluer les modèles** via le **score de Silhouette**, **Davies-Bouldin**, **Calinski-Harabasz**, la **méthode du coude (Elbow)** et la **cohérence qualitative** (exemples de films par famille).
- **★ Défi bonus** : suggérer des **films voisins** à partir d'un titre par **similarité cosinus**.

---

## 2. Fiche technique

| Élément | Détails |
| --- | --- |
| **Données** | MovieLens (GroupLens) — `movies.csv`, `ratings.csv`, `tags.csv`, `links.csv` |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, SQLAlchemy 2 (SQLite), Pydantic, Jinja2 |
| **Machine Learning** | Pandas, NumPy, SciPy, Scikit-learn (`MultiLabelBinarizer`, `StandardScaler`, `TruncatedSVD`, `TSNE`, `KMeans`, `AgglomerativeClustering`, `DBSCAN`, `silhouette_score`, `cosine_similarity`), Matplotlib, Seaborn |
| **Frontend** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons |
| **Base de données** | SQLite par défaut (`storage/app/moviecluster.db`) |
| **Tests & Notebook** | Pytest, HTTPX, `notebooks/MovieCluster.ipynb` |
| **Lien données** | [MovieLens (GroupLens)](https://grouplens.org/datasets/movielens/latest/) |

> **Note sur les données :** Les fichiers CSV MovieLens standards ne contiennent pas directement la durée des films (`duration_min`). Le seeder intégré (`MovieLensSeeder.py`) génère/enrichit un catalogue MovieLens prêt à l'emploi (avec durées réalistes par genre) et la popularité est calculée via `log1p(rating_count)`.

---

## 3. Architecture & Schémas Mermaid

### 3.1. Architecture MVC + SPA (Flux d'une requête)

```mermaid
flowchart TD
    User["Utilisateur (Navigateur)"]

    subgraph Frontend["Frontend SPA — React 19 + Vite (resources/js/)"]
        Layout["AppLayout (Sidebar, Thème Light/Dark)"]
        Pages["12 Pages React (Dashboard, Movies, Clustering...)"]
        Hook["useFetch / api.ts"]
        Layout --> Pages --> Hook
    end

    subgraph WebLayer["Serveur FastAPI (main.py / bootstrap/app.py)"]
        WebRoutes["routes/web.py (Sert app.html + assets Vite)"]
        ApiRoutes["routes/api.py (Préfixe /api)"]
        Controllers["app/Http/Controllers/ (8 Controllers)"]
    end

    subgraph DomainLayer["Couche Métier & Machine Learning"]
        Services["app/Services/ (Dataset, Movie, Preprocessing, Reduction, Clustering, Evaluation, Recommendation)"]
        ML["app/MachineLearning/ (Encoder, Scaler, SVD, TSNE, KMeans, Agglomerative, DBSCAN, Silhouette)"]
        Services --> ML
    end

    subgraph Persistence["Persistance & Stockage"]
        Models["app/Models/ (SQLAlchemy ORM)"]
        DB[("SQLite — storage/app/moviecluster.db")]
        CSV["storage/app/datasets/*.csv"]
        Models --> DB
    end

    User -->|"GET / , /movies , /clustering..."| WebRoutes
    WebRoutes -->|"HTML + JS/CSS"| Frontend
    Hook -->|"GET / POST / DELETE /api/*"| ApiRoutes
    ApiRoutes --> Controllers --> Services
    Services --> Models
    Services --> CSV
```

### 3.2. Pipeline Machine Learning

```mermaid
flowchart LR
    A["CSVs MovieLens\n(movies, ratings, tags, links)"] --> B["Nettoyage & Agrégation\n(Cleaner + DatasetService)"]
    B --> C["Encodage Multi-Genres\n(MultiLabelBinarizer × genre_weight)"]
    B --> D["Standardisation Numérique\n(StandardScaler × numeric_weight)\nNote, log_popularity, Durée, Année"]
    C --> E["Matrice de Features X\n(n_films × n_features)"]
    D --> E

    E --> F["Réduction Linéaire\n(TruncatedSVD → k composantes)"]
    F --> G["Projection 2D\n(t-SNE pour visualisation)"]

    F --> H1["K-Means\n(k clusters)"]
    F --> H2["Agglomératif\n(ward / complete / average)"]
    F --> H3["DBSCAN\n(eps, min_samples + bruit -1)"]

    H1 --> I["Évaluation\n(Silhouette, Davies-Bouldin,\nCalinski-Harabasz, Elbow)"]
    H2 --> I
    H3 --> I

    E --> J["Défi Bonus\n(Similarité Cosinus → Top-K films voisins)"]
```

### 3.3. Schéma de la base de données (ER Diagram)

```mermaid
erDiagram
    DATASETS ||--o{ MOVIES : "contient"
    MOVIES ||--o{ RATINGS : "reçoit"
    MOVIES ||--o{ TAGS : "possède"
    MOVIES }o--o{ GENRES : "movie_genres"
    MOVIES ||--o{ MOVIE_CLUSTERS : "est assigné à"
    TRAINING_RUNS ||--o{ MOVIE_CLUSTERS : "génère"

    DATASETS {
        int id PK
        string name
        string source
        int movies_count
        int ratings_count
        int tags_count
        string status
        datetime created_at
    }

    MOVIES {
        int id PK
        int movie_id UK
        string title
        string clean_title
        int release_year
        string genres_raw
        float avg_rating
        int rating_count
        float rating_std
        int duration_min
        int tag_count
        int dataset_id FK
    }

    GENRES {
        int id PK
        string name UK
    }

    RATINGS {
        int id PK
        int user_id
        int movie_id FK
        float rating
        int timestamp
    }

    TAGS {
        int id PK
        int user_id
        int movie_id FK
        string tag
        int timestamp
    }

    TRAINING_RUNS {
        int id PK
        string name
        string algorithm
        int n_clusters
        text params_json
        float silhouette_score
        float davies_bouldin_score
        float calinski_harabasz_score
        int n_movies
        int noise_count
        datetime created_at
    }

    MOVIE_CLUSTERS {
        int id PK
        int training_run_id FK
        int movie_id FK
        int cluster_label
        float svd_x
        float svd_y
        float tsne_x
        float tsne_y
        float silhouette_sample
    }
```

### 3.4. Carte des pages & appels API

```mermaid
flowchart LR
    subgraph Workspace["Espace de travail"]
        P1["/ Tableau de bord"]
        P2["/movies Catalogue"]
        P3["/movies/:id Fiche film"]
        P4["/datasets Datasets"]
        P5["/datasets/create Importer"]
    end

    subgraph MLPages["Machine Learning"]
        P6["/preprocessing Prétraitement"]
        P7["/reduction SVD & t-SNE"]
        P8["/clustering Modèles"]
        P9["/clustering/create Entraîner"]
        P10["/clustering/:id Détails Run"]
        P11["/evaluation Évaluation"]
    end

    subgraph Bonus["Exploration"]
        P12["/recommendations Films voisins"]
    end

    P1 -->|"GET /api/dashboard"| API["FastAPI /api"]
    P2 -->|"GET /api/movies"| API
    P3 -->|"GET /api/movies/:id + /recommendations"| API
    P4 -->|"GET /api/datasets"| API
    P5 -->|"POST /api/datasets/import & /upload"| API
    P6 -->|"GET /api/preprocessing"| API
    P7 -->|"GET /api/reduction"| API
    P8 -->|"GET & DELETE /api/clustering"| API
    P9 -->|"POST /api/clustering/train"| API
    P10 -->|"GET /api/clustering/:id"| API
    P11 -->|"GET /api/evaluation"| API
    P12 -->|"GET /api/recommendations"| API
```

---

## 4. Structure du projet

```text
CineCluster/
├── app/
│   ├── Http/
│   │   ├── Controllers/           # 8 contrôleurs API (Dashboard, Movie, Dataset, Preprocessing, Reduction, Clustering, Evaluation, Recommendation)
│   │   ├── Middleware/            # Configuration CORS (cors.py)
│   │   └── Requests/              # Validation Pydantic (ImportDatasetRequest, TrainModelRequest)
│   ├── MachineLearning/
│   │   ├── Algorithms/            # KMeans.py, Agglomerative.py, DBSCAN.py
│   │   ├── Metrics/               # Silhouette.py (Silhouette, Davies-Bouldin, Calinski-Harabasz)
│   │   ├── Preprocessing/         # Cleaner.py, Encoder.py (MultiLabelBinarizer), Scaler.py (StandardScaler)
│   │   └── Reduction/             # SVD.py (TruncatedSVD), TSNE.py (TSNE)
│   ├── Models/                    # Modèles SQLAlchemy (Movie, Genre, Rating, Tag, Dataset, TrainingRun, MovieCluster)
│   ├── Providers/                 # AppServiceProvider.py (initialisation DB + modèles baseline au démarrage)
│   ├── Services/                  # Logique métier & orchestration ML (7 services)
│   └── Jobs/                      # TrainClusteringJob.py
├── bootstrap/
│   └── app.py                     # Factory FastAPI create_app(), lifespan, montage /build & /images
├── config/
│   ├── app.py                     # Paramètres généraux (.env)
│   ├── database.py                # Moteur SQLAlchemy & SessionLocal
│   └── machine_learning.py        # Hyperparamètres ML par défaut
├── database/
│   ├── migrations/                # Configuration Alembic
│   ├── seeders/                   # MovieLensSeeder.py (génération/import CSV MovieLens)
│   └── factories/                 # MovieFactory.py
├── resources/
│   ├── css/                       # app.css, cinecluster-theme.css (Tailwind CSS v4)
│   ├── js/
│   │   ├── components/            # ui/, charts/ (BarChart, ClusterScatterPlot), movies/, clustering/
│   │   ├── hooks/                 # useFetch.ts
│   │   ├── layouts/               # app-layout.tsx (Sidebar, Topbar, Thème)
│   │   ├── lib/                   # api.ts (helpers fetch + palette couleurs clusters)
│   │   ├── pages/                 # 12 pages React (voir section 7)
│   │   ├── types/                 # Types TypeScript (index.ts)
│   │   └── app.tsx                # Routeur React (BrowserRouter)
│   └── views/
│       └── app.html               # Template Jinja2 hôte de la SPA
├── routes/
│   ├── api.py                     # Tous les endpoints REST (/api/*)
│   └── web.py                     # Routes SPA servant app.html
├── storage/
│   └── app/
│       ├── datasets/              # movies.csv, ratings.csv, tags.csv, links.csv
│       ├── processed/             # features_snapshot.csv (export matrice prétraitée)
│       └── moviecluster.db        # Base SQLite générée automatiquement
├── notebooks/
│   └── MovieCluster.ipynb         # Notebook d'exploration et d'analyse ML
├── tests/
│   ├── Feature/test_api.py        # Tests d'intégration FastAPI
│   └── Unit/test_ml_pipeline.py   # Tests unitaires du pipeline ML
├── main.py                        # Point d'entrée Uvicorn/FastAPI
├── manage.py                      # CLI de gestion (seed, train, serve, reset)
├── requirements.txt               # Dépendances Python
├── package.json                   # Dépendances Node/React/Vite
├── vite.config.ts                 # Config Vite + proxy /api vers :8000
└── .env.example                   # Variables d'environnement par défaut
```

---

## 5. Installation

### Prérequis

- **Python 3.11+** (`python --version`)
- **Node.js 18+ / 22+** et **npm** (`node -v`, `npm -v`)

### Étape 1 — Cloner le projet et créer l'environnement virtuel Python

Sur **Windows (PowerShell)** :

```powershell
cd "c:\engeniery\Maching Learning\CineCluster"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Sur **Linux / macOS** :

```bash
cd CineCluster
python3 -m venv .venv
source .venv/bin/activate
```

### Étape 2 — Installer les dépendances Python

```bash
pip install -r requirements.txt
```

### Étape 3 — Configurer les variables d'environnement (`.env`)

Si le fichier `.env` n'existe pas encore, copier `.env.example` :

```powershell
Copy-Item .env.example .env
```

Variables principales dans `.env` :

| Variable | Valeur par défaut | Rôle |
| --- | --- | --- |
| `APP_NAME` | `MovieCluster` | Nom de l'application |
| `APP_DEBUG` | `true` | Active le rechargement auto Uvicorn |
| `APP_HOST` / `APP_PORT` | `127.0.0.1` / `8000` | Adresse et port du serveur FastAPI |
| `DATABASE_URL` | `sqlite:///./storage/app/moviecluster.db` | Chemin de la base SQLite |
| `ML_DEFAULT_N_CLUSTERS` | `6` | Nombre de clusters par défaut (`k`) |
| `ML_DEFAULT_SVD_COMPONENTS` | `10` | Nombre de composantes SVD par défaut |
| `ML_DEFAULT_TSNE_PERPLEXITY` | `30` | Perplexité t-SNE par défaut |
| `ML_RANDOM_STATE` | `42` | Graine aléatoire pour la reproductibilité |

### Étape 4 — Installer et compiler le Frontend (React + Vite)

```bash
npm install
npm run build
```

> `npm run build` vérifie le typage TypeScript (`tsc --noEmit`) puis compile le bundle dans `public/build/` avec un `manifest.json` lu automatiquement par FastAPI (`routes/web.py`).

---

## 6. Utilisation (Usage)

### 6.1. Lancer l'application complète (Mode standard)

Une fois `npm run build` effectué :

```bash
python main.py
```

Ouvrir **[http://127.0.0.1:8000](http://127.0.0.1:8000)** dans le navigateur.

**Que se passe-t-il au premier démarrage ?**
La fonction `boot_application()` (`app/Providers/AppServiceProvider.py`) s'exécute automatiquement dans le `lifespan` FastAPI :
1. Crée toutes les tables SQLite si elles n'existent pas.
2. Importe automatiquement le dataset MovieLens depuis `storage/app/datasets/` (via `DatasetService.ensure_initial_dataset`).
3. Entraîne automatiquement les **3 modèles de référence** (via `ClusteringService.ensure_default_runs`) :
   - `K-Means (k=6) — Baseline`
   - `Agglomerative Ward (k=6)`
   - `DBSCAN Density (eps=1.75)`

La documentation interactive de l'API (Swagger UI) est accessible sur **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**.

### 6.2. Lancer en mode Développement (Hot-Reload Frontend + Backend)

Ouvrir **2 terminaux** :

- **Terminal 1 (Backend FastAPI)** :
  ```bash
  python manage.py serve
  ```
- **Terminal 2 (Frontend Vite avec proxy `/api` → `http://127.0.0.1:8000`)** :
  ```bash
  npm run dev
  ```

Accéder à **[http://localhost:5173](http://localhost:5173)** pour bénéficier du rechargement instantané React/Tailwind.

### 6.3. Commandes CLI (`manage.py`)

```bash
python manage.py seed   # Régénère les CSV MovieLens dans storage/app/datasets/ et les importe en SQLite
python manage.py train  # Entraîne les 3 modèles de référence (K-Means, Agglomératif Ward, DBSCAN)
python manage.py serve  # Démarre le serveur FastAPI avec reload=True
python manage.py reset  # Supprime et recrée toutes les tables SQLite (⚠ efface les données existantes)
```

### 6.4. Lancer les tests & le Notebook

```bash
# Exécuter les tests unitaires (pipeline ML) et fonctionnels (API FastAPI)
pytest
```

Pour l'analyse exploratoire hors interface web, ouvrir `notebooks/MovieCluster.ipynb` dans Jupyter / VS Code.

---

## 7. Guide détaillé de chaque page

Toutes les pages partagent le layout global **`AppLayout`** (`resources/js/layouts/app-layout.tsx`), qui offre :
- Une **barre latérale (sidebar)** organisée en 3 sections (*Espace de travail*, *Machine Learning*, *Exploration*), rétractable sur desktop et en tiroir sur mobile.
- Un **fil d'Ariane** indiquant la page active.
- Un **sélecteur de thème** persistant (`localStorage`) : **Clair (Light)**, **Sombre (Dark)** ou **Système**.

### 7.1. Tableau de bord — `/`
- **Fichier :** `resources/js/pages/dashboard.tsx` | **API :** `GET /api/dashboard`
- **Rôle :** Vue synthétique de tout le studio ML.
- **Contenu & interactions :**
  - **4 cartes KPI** : nombre de films indexés (avec genres & notes), note moyenne (et durée moyenne), meilleur score de Silhouette (et nom du modèle gagnant), nombre total d'entraînements.
  - **Carte interactive des familles de films (`ClusterScatterPlot`)** : nuage de points 2D basculable entre **t-SNE** et **SVD**, filtrable par cluster, et cliquable sur chaque point pour ouvrir directement la fiche du film.
  - **Liste des modèles récents** : accès rapide aux derniers `TrainingRun` avec algorithme, nombre de clusters et score de Silhouette.
  - **Grille des familles de films détectées (`ClusterCard`)** : affiche chaque cluster du dernier modèle avec ses genres dominants, statistiques moyennes et exemples représentatifs de films.
  - Boutons d'accès rapide vers **Films voisins** (`/recommendations`) et **Nouvel entraînement** (`/clustering/create`).

### 7.2. Catalogue de films — `/movies`
- **Fichier :** `resources/js/pages/movies/index.tsx` | **API :** `GET /api/movies`
- **Rôle :** Explorer, rechercher et filtrer tous les films importés en base.
- **Contenu & interactions :**
  - **Barre de recherche** par titre (ex. *Matrix*, *Inception*, *Toy Story*).
  - **Filtre par genre** (liste dynamique issue de la base).
  - **Tri dynamique** : par popularité (`rating_count`), meilleures notes (`avg_rating`), année de sortie (`release_year`), durée (`duration_min`) ou titre (A-Z).
  - **Grille paginée** (24 films par page) affichant des cartes `MovieCard` avec note, genres, année et cluster assigné.

### 7.3. Fiche détaillée d'un film — `/movies/:movieId`
- **Fichier :** `resources/js/pages/movies/show.tsx` | **API :** `GET /api/movies/{movie_id}` et `GET /api/recommendations?movie_id={id}&top_k=6`
- **Rôle :** Consulter toutes les métadonnées d'un film et ses recommandations immédiates.
- **Contenu & interactions :**
  - **En-tête détaillé** : titre nettoyé, note moyenne (`/5`), nombre de notes, durée en minutes, année de sortie.
  - **Badge du cluster assigné** (avec pastille de couleur et lien vers le `TrainingRun` correspondant, ou indication `Bruit (-1)` pour DBSCAN).
  - **Badges de genres** et **tags utilisateurs** (`#tag`).
  - **Section « Films voisins recommandés »** : affiche les 6 films les plus proches par similarité cosinus avec pourcentage de similarité (`similarity_pct%`) et indication `Même cluster ✓`.

### 7.4. Jeux de données (Datasets) — `/datasets`
- **Fichier :** `resources/js/pages/datasets/index.tsx` | **API :** `GET /api/datasets`
- **Rôle :** Suivre les datasets importés et vérifier les fichiers CSV disponibles sur disque.
- **Contenu & interactions :**
  - **Historique des imports** : nom, source, nombre de films, notes, tags et statut (`ready`).
  - **Inspecteur de fichiers locaux** : liste les fichiers présents dans `storage/app/datasets/` (`movies.csv`, `ratings.csv`, `tags.csv`, `links.csv`) avec leur taille en Ko.
  - Bouton **Importer un dataset** vers `/datasets/create`.

### 7.5. Importer / Téléverser un dataset — `/datasets/create`
- **Fichier :** `resources/js/pages/datasets/create.tsx` | **API :** `POST /api/datasets/import` et `POST /api/datasets/upload`
- **Rôle :** Recharger les données ou importer de nouveaux fichiers CSV MovieLens.
- **Contenu & interactions :**
  - **Formulaire 1 — Synchronisation locale** : importe les CSV présents dans `storage/app/datasets/` avec option `reseed_default` pour régénérer le catalogue MovieLens par défaut (200 films + notes + tags).
  - **Formulaire 2 — Téléversement (Upload)** : permet d'uploader directement `movies.csv` (requis) ainsi que `ratings.csv`, `tags.csv` et `links.csv` (optionnels).

### 7.6. Prétraitement & Encodage Multi-Genres — `/preprocessing`
- **Fichier :** `resources/js/pages/preprocessing/index.tsx` | **API :** `GET /api/preprocessing?genre_weight=...&numeric_weight=...`
- **Rôle :** Inspecter et calibrer en temps réel la construction de la matrice de caractéristiques $X$.
- **Contenu & interactions :**
  - **2 curseurs interactifs** :
    - `Poids des genres encodés` (`0.5x` à `3.0x`, défaut `1.5x`).
    - `Poids des variables numériques` (`0.5x` à `3.0x`, défaut `1.0x`).
  - **Barre de répartition de variance en direct** : montre la part de variance portée par les genres vs les variables numériques, ainsi que la norme $L_2$ moyenne des vecteurs.
  - **4 KPIs** : films traités, genres encodés, dimensions totales de la matrice, norme $L_2$ moyenne.
  - **Graphique en barres horizontales** : distribution des 12 genres les plus fréquents (nombre et %).
  - **Statistiques des variables standardisées** : moyenne, écart-type $\sigma$ et intervalle `[min .. max]` pour `avg_rating`, `log_popularity`, `release_year`, `duration_min`, `rating_std`.
  - **Tableau d'aperçu des vecteurs encodés & pondérés** : montre pour un échantillon de films les genres actifs, la somme pondérée des genres, les scores centrés-réduits `(z)` et la norme $\|x\|_2$. Sauvegarde aussi un snapshot dans `storage/app/processed/features_snapshot.csv`.

### 7.7. Réduction de dimension (SVD & t-SNE) — `/reduction`
- **Fichier :** `resources/js/pages/reduction/index.tsx` | **API :** `GET /api/reduction?n_components=...&perplexity=...`
- **Rôle :** Explorer la compression de l'espace vectoriel et la séparation visuelle des films en 2D.
- **Contenu & interactions :**
  - **Contrôles interactifs** : curseur `Composantes SVD` (`2` à `18`, défaut `10`), curseur `Perplexité t-SNE` (`5` à `50`, défaut `30`), et bouton de bascule **Vue t-SNE 2D / Vue SVD 2D**.
  - **Nuage de points 2D (`ClusterScatterPlot`)** : affiche la projection `original_dimensions → SVD → t-SNE 2D` avec coloration par cluster et filtrage interactif.
  - **Panneau Variance expliquée (SVD)** : graphique en barres de la variance expliquée par chaque composante `SVD #1..#k` et variance cumulée totale, plus la perplexité utilisée et la **divergence KL** de t-SNE.

### 7.8. Modèles de Clustering — `/clustering`
- **Fichier :** `resources/js/pages/clustering/index.tsx` | **API :** `GET /api/clustering` et `DELETE /api/clustering/{run_id}`
- **Rôle :** Gérer l'historique de toutes les expériences de clustering entraînées.
- **Contenu & interactions :**
  - **Grille de cartes d'expériences** : nom du modèle, badge algorithme (`kmeans`, `agglomerative`, `dbscan`), score de Silhouette, nombre de clusters trouvés (et nombre de points de bruit pour DBSCAN).
  - **Actions** : lien **Explorer les familles** (`/clustering/:runId`), bouton **Supprimer** un run, et bouton **Entraîner un modèle** (`/clustering/create`).

### 7.9. Entraîner un modèle de clustering — `/clustering/create`
- **Fichier :** `resources/js/pages/clustering/create.tsx` | **API :** `POST /api/clustering/train`
- **Rôle :** Configurer et lancer un nouvel entraînement complet (Prétraitement → SVD → t-SNE → Clustering → Métriques → Sauvegarde SQLite).
- **Contenu & interactions :**
  - **Sélecteur d'algorithme** :
    - **K-Means** : réglage du nombre de clusters $k$ (`2` à `12`).
    - **Agglomératif** : réglage de $k$ (`2` à `12`) et de la méthode de liaison `linkage` (`ward`, `complete`, `average`).
    - **DBSCAN** : réglage du rayon `eps` (`0.50` à `3.50`) et de `min_samples` (`2` à `15`).
  - **Paramètres partagés du pipeline** : nom personnalisé de l'expérience, nombre de `Composantes SVD` (`2` à `18`), et `Poids des genres` (`0.5x` à `3.0x`).
  - À la fin de l'entraînement, redirige automatiquement vers la page de résultats `/clustering/:runId`.

### 7.10. Détails d'un modèle & Familles de films — `/clustering/:runId`
- **Fichier :** `resources/js/pages/clustering/show.tsx` | **API :** `GET /api/clustering/{run_id}`
- **Rôle :** Analyser en profondeur un entraînement spécifique et illustrer chaque groupe par des exemples.
- **Contenu & interactions :**
  - **En-tête & 3 métriques de qualité** : **Silhouette**, **Davies-Bouldin** et **Calinski-Harabasz**, plus le nombre de films, clusters et outliers éventuels.
  - **Visualisation interactive t-SNE / SVD** : cliquer sur un cluster dans la légende filtre à la fois le graphique et la liste des cartes de clusters ci-dessous.
  - **Illustration des groupes par exemples (`ClusterCard`)** : pour chaque famille, affiche le profil moyen (note, durée, genres majoritaires) et des films exemples cliquables.

### 7.11. Évaluation & Cohérence Qualitative — `/evaluation`
- **Fichier :** `resources/js/pages/evaluation/index.tsx` | **API :** `GET /api/evaluation`
- **Rôle :** Comparer objectivement tous les modèles entraînés et valider la cohérence métier des clusters.
- **Contenu & interactions :**
  - **Bannière « Meilleur modèle »** : met en avant le modèle ayant le score de Silhouette le plus élevé avec un lien direct **Inspecter**.
  - **Tableau comparatif** (K-Means vs Agglomératif vs DBSCAN) : compare **Silhouette ↑** (plus grand = mieux), **Davies-Bouldin ↓** (plus petit = mieux) et **Calinski-Harabasz ↑** (plus grand = mieux).
  - **Analyse K-Means ($k = 2 \dots 10$)** :
    - Graphique du **Score de Silhouette par $k$**.
    - Graphique de l'**Inertie K-Means (Méthode du coude / Elbow)**.
  - **Cohérence qualitative du meilleur modèle** : affiche les cartes `ClusterCard` du modèle gagnant pour inspecter la pertinence humaine des regroupements.

### 7.12. Films voisins (★ Défi Bonus) — `/recommendations`
- **Fichier :** `resources/js/pages/recommendations/index.tsx` | **API :** `GET /api/recommendations?title=...&top_k=...`
- **Rôle :** Suggérer les films les plus proches d'un titre donné par **similarité cosinus** dans l'espace vectoriel multi-genres & caractéristiques.
- **Contenu & interactions :**
  - **Barre de recherche par titre** (recherche exacte ou partielle, insensible à la casse) + sélecteur **Top 6 / Top 8 / Top 12 voisins**.
  - **Boutons de suggestions rapides** (*The Matrix*, *Toy Story*, *The Godfather*, *Spirited Away*, *The Shining*, *Interstellar*, *Parasite*, *Amelie*).
  - **Carte du film de référence** : genres, note, nombre de notes, durée et cluster.
  - **Grille des films voisins** : classés par rang (`#1..#K`) avec **pourcentage de similarité cosinus**, mise en surbrillance des **genres partagés**, note moyenne et badge indiquant si le voisin appartient au **même cluster** ou à un autre cluster.

---

## 8. Référence des endpoints API (`routes/api.py`)

| Méthode | Endpoint | Contrôleur | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | `DashboardController.index` | KPIs globaux, meilleur run, runs récents, points 2D et clusters |
| `GET` | `/api/movies` | `MovieController.index` | Catalogue paginé avec recherche, filtre genre et tri |
| `GET` | `/api/movies/{movie_id}` | `MovieController.show` | Détails complets d'un film, tags et cluster assigné |
| `GET` | `/api/datasets` | `DatasetController.index` | Historique des datasets et fichiers CSV sur disque |
| `POST` | `/api/datasets/import` | `DatasetController.store` | Réimporte (et optionnellement régénère) les CSV locaux |
| `POST` | `/api/datasets/upload` | `DatasetController.upload` | Upload multipart de fichiers CSV MovieLens |
| `GET` | `/api/preprocessing` | `PreprocessingController.index` | Calcule et résume la matrice encodée + standardisée |
| `GET` | `/api/reduction` | `ReductionController.index` | Calcule les projections SVD et t-SNE + variance expliquée |
| `GET` | `/api/clustering` | `ClusteringController.index` | Liste tous les `TrainingRun` enregistrés |
| `POST` | `/api/clustering/train` | `ClusteringController.store` | Lance un nouvel entraînement (K-Means, Agglomerative, DBSCAN) |
| `GET` | `/api/clustering/{run_id}` | `ClusteringController.show` | Détails, métriques, points 2D et profils de clusters d'un run |
| `DELETE` | `/api/clustering/{run_id}` | `ClusteringController.destroy` | Supprime un `TrainingRun` et ses assignations |
| `GET` | `/api/evaluation` | `EvaluationController.index` | Tableau comparatif, courbe Elbow/Silhouette ($k=2..10$) et meilleur modèle |
| `GET` | `/api/recommendations` | `RecommendationController.index` | Top-K films voisins par similarité cosinus (`title` ou `movie_id`) |

---

## 9. Source des données

MovieLens — GroupLens Research, University of Minnesota.

Référence : F. Maxwell Harper et Joseph A. Konstan (2015), *The MovieLens Datasets: History and Context*. [DOI: 10.1145/2827872](https://doi.org/10.1145/2827872).

Respecter les conditions d'utilisation figurant dans le README original du dataset.

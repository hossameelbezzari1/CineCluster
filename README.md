# MovieCluster — ML26-B18

## 1. Présentation du projet

**Regroupement de films selon leurs caractéristiques**

**ID :** ML26-B18 — **Niveau :** ★★☆ Intermédiaire

Les plateformes organisent d’immenses catalogues. Les films sont regroupés selon leurs genres, notes, durée et popularité, pour faire émerger des familles cohérentes.

MovieCluster est une application web de segmentation de films par apprentissage non supervisé, organisée selon une architecture MVC inspirée de Laravel.

## 2. Travail demandé

- Encoder les genres multiples.
- Réduire la dimension (SVD, t-SNE).
- Illustrer chaque groupe par des exemples.
- Évaluer les modèles par le score de silhouette et la cohérence qualitative.

### ★ Défi bonus

Suggérer des films voisins à partir d’un titre.

## 3. Fiche technique

| Élément | Détails |
| --- | --- |
| Données | MovieLens (GroupLens) |
| Modèles | K-Means, Agglomératif, DBSCAN |
| Réduction | SVD, t-SNE |
| Évaluation | Silhouette, cohérence qualitative |
| Technologies demandées | Python, Pandas, Scikit-learn, Matplotlib |
| Lien données | [MovieLens](https://grouplens.org/datasets/movielens/latest/) |
| Niveau | ★★☆ Intermédiaire |

**Limite des données :** les CSV MovieLens fournis ne contiennent pas la durée des films. Elle doit être obtenue auprès d’une source complémentaire (par exemple TMDB via `tmdbId`) ou son absence doit être documentée. La popularité peut être mesurée par le nombre de notes.

## 4. Architecture et technologies

- **Backend** : Python, FastAPI, SQLAlchemy (SQLite par défaut), Pydantic, Jinja2.
- **Machine Learning** : Pandas, NumPy, Scikit-learn (`MultiLabelBinarizer`, `StandardScaler`, `TruncatedSVD`, `TSNE`, `KMeans`, `AgglomerativeClustering`, `DBSCAN`, `silhouette_score`, `cosine_similarity`), Matplotlib.
- **Frontend** : React 19, TypeScript, Vite, Tailwind CSS v4, React Router.
- **Notebook** : `notebooks/MovieCluster.ipynb`.

L’application adopte une architecture MVC avec une couche Services et une couche MachineLearning :

| Couche | Responsabilité |
| --- | --- |
| Models | Données et persistance SQLAlchemy |
| Views | Pages React dans `resources/js/pages/` |
| Controllers | Traitement des requêtes HTTP |
| Services | Logique métier et orchestration |
| MachineLearning | Algorithmes, prétraitement, réduction et métriques |
| Routes | Points d’entrée web et API |

## 5. Structure du projet

```text
MovieCluster/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── DashboardController.py
│   │   │   ├── MovieController.py
│   │   │   ├── DatasetController.py
│   │   │   ├── PreprocessingController.py
│   │   │   ├── ReductionController.py
│   │   │   ├── ClusteringController.py
│   │   │   ├── EvaluationController.py
│   │   │   └── RecommendationController.py
│   │   ├── Middleware/
│   │   └── Requests/
│   │       ├── ImportDatasetRequest.py
│   │       └── TrainModelRequest.py
│   ├── Models/
│   │   ├── Movie.py
│   │   ├── Rating.py
│   │   ├── Tag.py
│   │   ├── Genre.py
│   │   ├── Dataset.py
│   │   ├── TrainingRun.py
│   │   └── MovieCluster.py
│   ├── Services/
│   │   ├── DatasetService.py
│   │   ├── MovieService.py
│   │   ├── PreprocessingService.py
│   │   ├── ReductionService.py
│   │   ├── ClusteringService.py
│   │   ├── EvaluationService.py
│   │   └── RecommendationService.py
│   ├── MachineLearning/
│   │   ├── Algorithms/
│   │   │   ├── KMeans.py
│   │   │   ├── Agglomerative.py
│   │   │   └── DBSCAN.py
│   │   ├── Preprocessing/
│   │   │   ├── Cleaner.py
│   │   │   ├── Encoder.py
│   │   │   └── Scaler.py
│   │   ├── Reduction/
│   │   │   ├── SVD.py
│   │   │   └── TSNE.py
│   │   └── Metrics/
│   │       └── Silhouette.py
│   ├── Jobs/
│   └── Providers/
├── bootstrap/
│   └── app.py
├── config/
│   ├── app.py
│   ├── database.py
│   └── machine_learning.py
├── database/
│   ├── migrations/
│   ├── seeders/
│   └── factories/
├── public/
│   ├── images/
│   ├── build/
│   └── favicon.ico
├── resources/
│   ├── css/
│   │   └── app.css
│   ├── js/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── charts/
│   │   │   ├── movies/
│   │   │   └── clustering/
│   │   ├── layouts/
│   │   │   └── app-layout.tsx
│   │   ├── pages/
│   │   │   ├── dashboard.tsx
│   │   │   ├── movies/
│   │   │   │   ├── index.tsx
│   │   │   │   └── show.tsx
│   │   │   ├── datasets/
│   │   │   │   ├── index.tsx
│   │   │   │   └── create.tsx
│   │   │   ├── preprocessing/
│   │   │   │   └── index.tsx
│   │   │   ├── reduction/
│   │   │   │   └── index.tsx
│   │   │   ├── clustering/
│   │   │   │   ├── index.tsx
│   │   │   │   ├── create.tsx
│   │   │   │   └── show.tsx
│   │   │   ├── evaluation/
│   │   │   │   └── index.tsx
│   │   │   └── recommendations/
│   │   │       └── index.tsx
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── types/
│   │   └── app.tsx
│   └── views/
│       └── app.html
├── routes/
│   ├── web.py
│   └── api.py
├── storage/
│   ├── app/
│   │   ├── datasets/
│   │   │   ├── movies.csv
│   │   │   ├── ratings.csv
│   │   │   ├── tags.csv
│   │   │   └── links.csv
│   │   ├── processed/
│   │   ├── models/
│   │   └── exports/
│   ├── logs/
│   └── cache/
├── notebooks/
│   └── MovieCluster.ipynb
├── tests/
│   ├── Feature/
│   └── Unit/
├── .env
├── .env.example
├── .gitignore
├── main.py
├── manage.py
├── alembic.ini
├── requirements.txt
├── package.json
├── tsconfig.json
├── vite.config.ts
├── docker-compose.yml
└── README.md
```

## 6. Configuration des routes

### `routes/api.py`

```python
from fastapi import APIRouter
from app.Http.Controllers.MovieController import MovieController

router = APIRouter(prefix="/api")

router.get("/movies")(MovieController.index)
router.get("/movies/{movie_id}")(MovieController.show)
```

### `routes/web.py`

```python
from fastapi import APIRouter, Request
from fastapi.templating import Jinja2Templates

router = APIRouter()

templates = Jinja2Templates(
    directory="resources/views"
)


@router.get("/movies")
def movies(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="app.html"
    )
```

Ces extraits sont des exemples de configuration. Les routeurs doivent être enregistrés dans l’application FastAPI et les autres pages React doivent également être accessibles côté serveur.

## 7. Démarrage rapide

### 7.1. Installer les dépendances Python et Frontend

```bash
pip install -r requirements.txt
npm install
npm run build
```

### 7.2. Lancer l’application

```bash
python main.py
```

Ouvrir ensuite [http://127.0.0.1:8000](http://127.0.0.1:8000) dans votre navigateur.

Comportement prévu au premier démarrage : initialisation automatique de la base SQLite avec le jeu de données MovieLens (`storage/app/datasets/`) et entraînement des trois modèles de référence (K-Means, Agglomératif, DBSCAN).

### 7.3. Commandes utiles (`manage.py`)

```bash
python manage.py seed   # Régénérer et importer les CSV MovieLens
python manage.py train  # Entraîner K-Means, Agglomératif et DBSCAN
python manage.py serve  # Démarrer le serveur FastAPI
python manage.py reset  # Réinitialiser la base SQLite
```

La commande `reset` est destinée à la réinitialisation de la base : elle peut supprimer les données existantes. Les commandes et le démarrage automatique décrivent le fonctionnement prévu, non vérifié dans ce document.

### 7.4. Tests

```bash
pytest
```

## 8. Pipeline Machine Learning

1. Importer et nettoyer les données MovieLens.
2. Fusionner les caractéristiques par `movieId`.
3. Encoder les genres multiples, calculer la note moyenne et la popularité, puis normaliser les caractéristiques numériques.
4. Appliquer SVD pour réduire la dimension et t-SNE pour visualiser les films.
5. Entraîner K-Means, Agglomératif et DBSCAN.
6. Comparer les modèles par le score de silhouette et la cohérence qualitative, en tenant compte du bruit de DBSCAN.
7. Illustrer chaque groupe avec des exemples de films.
8. Suggérer des films voisins par similarité cosinus à partir d’un titre.

## 9. Source des données

MovieLens — GroupLens Research, University of Minnesota.

Référence : F. Maxwell Harper et Joseph A. Konstan (2015), *The MovieLens Datasets: History and Context*. [DOI: 10.1145/2827872](https://doi.org/10.1145/2827872).

Respecter les conditions d’utilisation figurant dans le README original du dataset.
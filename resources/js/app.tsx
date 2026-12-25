import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import "../css/app.css";
import { AppLayout } from "@/layouts/app-layout";
import DashboardPage from "@/pages/dashboard";
import MoviesIndexPage from "@/pages/movies/index";
import MovieShowPage from "@/pages/movies/show";
import DatasetsIndexPage from "@/pages/datasets/index";
import DatasetsCreatePage from "@/pages/datasets/create";
import PreprocessingPage from "@/pages/preprocessing/index";
import ReductionPage from "@/pages/reduction/index";
import ClusteringIndexPage from "@/pages/clustering/index";
import ClusteringCreatePage from "@/pages/clustering/create";
import ClusteringShowPage from "@/pages/clustering/show";
import EvaluationPage from "@/pages/evaluation/index";
import RecommendationsPage from "@/pages/recommendations/index";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/movies" element={<MoviesIndexPage />} />
          <Route path="/movies/:movieId" element={<MovieShowPage />} />
          <Route path="/datasets" element={<DatasetsIndexPage />} />
          <Route path="/datasets/create" element={<DatasetsCreatePage />} />
          <Route path="/preprocessing" element={<PreprocessingPage />} />
          <Route path="/reduction" element={<ReductionPage />} />
          <Route path="/clustering" element={<ClusteringIndexPage />} />
          <Route path="/clustering/create" element={<ClusteringCreatePage />} />
          <Route path="/clustering/:runId" element={<ClusteringShowPage />} />
          <Route path="/evaluation" element={<EvaluationPage />} />
          <Route path="/recommendations" element={<RecommendationsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

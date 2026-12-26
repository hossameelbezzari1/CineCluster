import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import "../css/app.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { DiscoverLayout } from "@/layouts/discover-layout";
import { AdminLayout } from "@/layouts/admin-layout";

// Public Discover pages
import DiscoverHomePage from "@/pages/discover/index";
import DiscoverBrowsePage from "@/pages/discover/browse";
import DiscoverSearchPage from "@/pages/discover/search";
import DiscoverMovieShowPage from "@/pages/discover/movies/show";
import DiscoverCollectionsIndexPage from "@/pages/discover/collections/index";
import DiscoverCollectionShowPage from "@/pages/discover/collections/show";
import DiscoverRecommendationsPage from "@/pages/discover/recommendations";

// User pages
import UserMyListPage from "@/pages/user/my-list";
import UserFavoritesPage from "@/pages/user/favorites";
import UserHistoryPage from "@/pages/user/history";
import UserRatingsPage from "@/pages/user/ratings";
import UserProfilePage from "@/pages/user/profile";
import UserSettingsPage from "@/pages/user/settings";

// Auth pages
import LoginPage from "@/pages/auth/login";
import RegisterPage from "@/pages/auth/register";
import ForgotPasswordPage from "@/pages/auth/forgot-password";
import ResetPasswordPage from "@/pages/auth/reset-password";

// Existing ML Studio pages (reused under /admin)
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
import AdminRecommendationsLabPage from "@/pages/recommendations/index";

// New Admin Management pages
import AdminModelsPage from "@/pages/admin/models/index";
import AdminTMDBPage from "@/pages/admin/integrations/tmdb";
import AdminUsersPage from "@/pages/admin/users/index";
import AdminSettingsPage from "@/pages/admin/settings/index";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public CineCluster — Discover */}
          <Route element={<DiscoverLayout />}>
            <Route path="/" element={<DiscoverHomePage />} />
            <Route path="/browse" element={<DiscoverBrowsePage />} />
            <Route path="/search" element={<DiscoverSearchPage />} />
            <Route path="/movies" element={<Navigate to="/browse" replace />} />
            <Route path="/movies/:movieId" element={<DiscoverMovieShowPage />} />
            <Route path="/collections" element={<DiscoverCollectionsIndexPage />} />
            <Route path="/collections/:clusterId" element={<DiscoverCollectionShowPage />} />
            <Route path="/recommendations" element={<DiscoverRecommendationsPage />} />
            <Route path="/my-list" element={<UserMyListPage />} />
            <Route path="/favorites" element={<UserFavoritesPage />} />
            <Route path="/history" element={<UserHistoryPage />} />
            <Route path="/ratings" element={<UserRatingsPage />} />
            <Route path="/profile" element={<UserProfilePage />} />
            <Route path="/settings" element={<UserSettingsPage />} />
          </Route>

          {/* Authentication */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* CineCluster — ML Studio (Admin) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="movies" element={<MoviesIndexPage />} />
            <Route path="movies/:movieId" element={<MovieShowPage />} />
            <Route path="datasets" element={<DatasetsIndexPage />} />
            <Route path="datasets/create" element={<DatasetsCreatePage />} />
            <Route path="preprocessing" element={<PreprocessingPage />} />
            <Route path="reduction" element={<ReductionPage />} />
            <Route path="clustering" element={<ClusteringIndexPage />} />
            <Route path="clustering/create" element={<ClusteringCreatePage />} />
            <Route path="clustering/:runId" element={<ClusteringShowPage />} />
            <Route path="evaluation" element={<EvaluationPage />} />
            <Route path="models" element={<AdminModelsPage />} />
            <Route path="recommendations" element={<AdminRecommendationsLabPage />} />
            <Route path="integrations/tmdb" element={<AdminTMDBPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          {/* Legacy ML routes redirect smoothly to /admin/* */}
          <Route path="/datasets" element={<Navigate to="/admin/datasets" replace />} />
          <Route path="/datasets/create" element={<Navigate to="/admin/datasets/create" replace />} />
          <Route path="/preprocessing" element={<Navigate to="/admin/preprocessing" replace />} />
          <Route path="/reduction" element={<Navigate to="/admin/reduction" replace />} />
          <Route path="/clustering" element={<Navigate to="/admin/clustering" replace />} />
          <Route path="/clustering/create" element={<Navigate to="/admin/clustering/create" replace />} />
          <Route path="/clustering/:runId" element={<Navigate to="/admin/clustering" replace />} />
          <Route path="/evaluation" element={<Navigate to="/admin/evaluation" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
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

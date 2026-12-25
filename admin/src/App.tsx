import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

import { Layout, SuperAdminOnly } from './components/Layout';
import { AuthProvider } from './context/auth';
import { AdminsPage, AuditPage } from './pages/AdminsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EpisodeEditorPage } from './pages/EpisodeEditorPage';
import { ChangePasswordPage, LoginPage } from './pages/LoginPage';
import { SeriesDetailPage, SeriesListPage } from './pages/SeriesPages';
import { SupportPage } from './pages/SupportPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { OrdersPage, PostsPage, ProductsPage, ReadersPage } from './pages/ShopPages';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/mot-de-passe" element={<ChangePasswordPage />} />
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="series" element={<SeriesListPage />} />
            <Route path="series/:id" element={<SeriesDetailPage />} />
            <Route path="series/:seriesId/episodes/:episodeId" element={<EpisodeEditorPage />} />
            <Route path="commandes" element={<OrdersPage />} />
            <Route path="produits" element={<ProductsPage />} />
            <Route path="annonces" element={<PostsPage />} />
            <Route path="univers" element={<CollectionsPage />} />
            <Route path="lecteurs" element={<ReadersPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="administrateurs" element={<SuperAdminOnly><AdminsPage /></SuperAdminOnly>} />
            <Route path="journal" element={<SuperAdminOnly><AuditPage /></SuperAdminOnly>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

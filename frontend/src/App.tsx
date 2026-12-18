import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout, ProtectedRoute } from '@/components';
import { AboutPage } from '@/pages/about/AboutPage';
import { AuthPage } from '@/pages/auth/AuthPage';
import { ProfilePage } from '@/pages/auth/ProfilePage';
import { CaseDetailPage } from '@/pages/cases/CaseDetailPage';
import { CitingCasesPage } from '@/pages/citing/CitingCasesPage';
import { ComponentsShowcasePage } from '@/pages/dev/ComponentsShowcasePage';
import { HistoryPage } from '@/pages/history/HistoryPage';
import { HomePage } from '@/pages/home/HomePage';
import { NotFoundPage } from '@/pages/notfound/NotFoundPage';
import { ResultsPage } from '@/pages/results/ResultsPage';
import { SearchPage } from '@/pages/search/SearchPage';
import { SectionDetailPage } from '@/pages/sections/SectionDetailPage';
import { SectionsSearchPage } from '@/pages/sections/SectionsSearchPage';
import { StatsPage } from '@/pages/stats/StatsPage';

export const App: React.FC = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/signin" element={<AuthPage initialMode="signin" />} />
        <Route path="/signup" element={<AuthPage initialMode="signup" />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/dev/components" element={<ComponentsShowcasePage />} />

        {/* Protected routes: accessible after Sign In or Sign Up */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/results/:queryId" element={<ResultsPage />} />
          <Route path="/sections" element={<SectionsSearchPage />} />
          <Route path="/sections/:id" element={<SectionDetailPage />} />
          <Route path="/cases/:id" element={<CaseDetailPage />} />
          <Route path="/citing" element={<CitingCasesPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/history" element={<HistoryPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default App;

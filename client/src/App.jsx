import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const IncidentDetail = lazy(() => import('./pages/IncidentDetail.jsx'));
const IncidentList = lazy(() => import('./pages/IncidentList.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Postmortem = lazy(() => import('./pages/Postmortem.jsx'));
const ReportIncident = lazy(() => import('./pages/ReportIncident.jsx'));
const Team = lazy(() => import('./pages/Team.jsx'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="report" element={<ReportIncident />} />
        <Route path="incidents" element={<IncidentList />} />
        <Route path="incidents/:id" element={<IncidentDetail />} />
        <Route path="incidents/:id/postmortem" element={<Postmortem />} />
        <Route path="team" element={<Team />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

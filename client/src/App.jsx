import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import IncidentList from './pages/IncidentList.jsx';
import NotFound from './pages/NotFound.jsx';
import Postmortem from './pages/Postmortem.jsx';
import ReportIncident from './pages/ReportIncident.jsx';
import Team from './pages/Team.jsx';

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

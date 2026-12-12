import { Suspense, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { getStats } from '../api/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { Services } from '../utils/services.js';
import Sidebar from './Sidebar.jsx';

export default function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data } = useAsync(getStats, [pathname]);
  const services = data?.services.map(({ service }) => service) ?? [];
  const search = () => navigate('/incidents', { state: { isSearch: true } });

  useEffect(() => {
    const onKey = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key !== 'k') return;
      event.preventDefault();
      search();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <Services.Provider value={services}>
      <div className="flex min-h-dvh flex-col gap-2.5 p-2.5 md:flex-row md:items-start">
        <Sidebar services={services} onSearch={search} />
        <main className="card @container min-w-0 flex-1 md:min-h-[calc(100dvh-1.25rem)]">
          <Suspense fallback={<p className="text-soft p-5.5">Loading…</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </Services.Provider>
  );
}

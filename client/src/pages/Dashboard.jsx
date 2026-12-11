import { useState } from 'react';
import { useNavigate } from 'react-router';
import { getStats } from '../api/api.js';
import { DailyChart, ServiceDonut } from '../components/Charts.jsx';
import { Choice } from '../components/Fields.jsx';
import { RecurredList, StatTiles } from '../components/Overview.jsx';
import TopTable from '../components/TopTable.jsx';
import Page, { ReportLink } from '../components/Page.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { AsyncView, EmptyView } from '../components/StateViews.jsx';
import { useAsync } from '../hooks/useAsync.js';

const RANGES = [
  [14, 'Last 14 days'],
  [90, 'Last 90 days'],
];

function Overview({ stats, days, setDays }) {
  if (!stats.open && !stats.resolved) return <EmptyView />;
  return (
    <>
      <div>
        <h1 className="title-1">Reliability overview</h1>
        <p className="text-soft mt-1.5 text-[0.9375rem]">
          What keeps coming back, and what the team already knows how to fix.
        </p>
      </div>
      <StatTiles stats={stats} />
      <div className="pair items-stretch">
        <section className="card-body">
          <h2 className="text-base">Incidents by service</h2>
          <ServiceDonut services={stats.services} />
        </section>
        <TopTable items={stats.top} />
      </div>
      <div className="flex flex-wrap items-start gap-3.5">
        <section className="card-body min-w-0 flex-2 basis-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base">Occurrences per day</h2>
            <Choice
              isHidden
              label="Date range"
              options={RANGES}
              value={days}
              onChange={setDays}
            />
          </div>
          <DailyChart daily={stats.daily} />
        </section>
        <RecurredList items={stats.recurred} />
      </div>
    </>
  );
}

export default function Dashboard() {
  const [days, setDays] = useState(14);
  const navigate = useNavigate();
  const state = useAsync(() => getStats(days), [days]);
  const search = (q) => navigate(`/incidents?${new URLSearchParams({ q })}`);
  const actions = (
    <>
      <SearchBox onSearch={search} />
      <ReportLink />
    </>
  );
  return (
    <Page trail={[['Dashboard']]} actions={actions}>
      <AsyncView state={state}>
        {(stats) => <Overview stats={stats} days={days} setDays={setDays} />}
      </AsyncView>
    </Page>
  );
}

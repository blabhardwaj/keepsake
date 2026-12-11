import { Link, useLocation, useSearchParams } from 'react-router';
import { listIncidents } from '../api/api.js';
import Filters from '../components/Filters.jsx';
import IncidentTable, { Pager } from '../components/IncidentTable.jsx';
import Page, { ReportLink } from '../components/Page.jsx';
import { AsyncView, EmptyView } from '../components/StateViews.jsx';
import { useAsync } from '../hooks/useAsync.js';

const LIMIT = 20;

function NoResults() {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <p className="font-semibold">No incidents match these filters</p>
      <p className="text-soft">
        Search matches whole words, so try a different one.
      </p>
      <Link to="/incidents" className="btn">
        Clear filters
      </Link>
    </div>
  );
}

function Listing({ list, isFiltered, onPage }) {
  if (!list.items.length) return isFiltered ? <NoResults /> : <EmptyView />;
  return (
    <>
      <IncidentTable items={list.items} />
      <Pager
        page={list.page}
        pages={list.pages}
        total={list.total}
        limit={LIMIT}
        onPage={onPage}
      />
    </>
  );
}

export default function IncidentList() {
  const [query, setQuery] = useSearchParams();
  const { state: route, key } = useLocation();
  const state = useAsync(() => listIncidents(query), [query.toString()]);
  const isFiltered = query.size > 0;

  const change = (values) => {
    const next = { ...Object.fromEntries(query), page: '', ...values };
    setQuery(Object.entries(next).filter(([, value]) => value));
  };

  return (
    <Page trail={[['Incidents']]} actions={<ReportLink />}>
      <div className="flex items-baseline gap-3">
        <h1 className="title-1">Incidents</h1>
        {state.data && (
          <span className="text-soft text-[0.9375rem]">{`${state.data.total} ${isFiltered ? 'found' : 'total'}`}</span>
        )}
      </div>
      <Filters
        query={query}
        onChange={change}
        focusKey={route?.isSearch && key}
      />
      <section
        className={`card overflow-hidden ${state.loading ? 'opacity-70' : ''}`}
      >
        <AsyncView state={state}>
          {(list) => (
            <Listing
              list={list}
              isFiltered={isFiltered}
              onPage={(page) => change({ page: String(page) })}
            />
          )}
        </AsyncView>
      </section>
    </Page>
  );
}

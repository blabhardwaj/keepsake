import { Fragment } from 'react';
import { Link } from 'react-router';
import Icon from './Icon.jsx';

function Trail({ items }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="text-faint min-w-0 text-[0.8125rem]"
    >
      {items.map(([label, to], index) => (
        <Fragment key={label}>
          {index > 0 && ' / '}
          {to ? (
            <Link to={to} className="hover:text-ink">
              {label}
            </Link>
          ) : (
            <span className="text-ink font-medium">{label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export function ReportLink() {
  return (
    <Link to="/report" className="btn-dark">
      <Icon name="plus" />
      Report an error
    </Link>
  );
}

export default function Page({ trail, actions, children }) {
  return (
    <>
      <header className="border-hair flex min-h-17 flex-wrap items-center justify-between gap-3 border-b px-5.5 py-3">
        <Trail items={trail} />
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </header>
      <div className="flex flex-col gap-4.5 p-5.5">{children}</div>
    </>
  );
}

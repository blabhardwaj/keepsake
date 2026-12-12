import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { useAccount } from '../hooks/useAccount.js';
import { initials } from '../utils/format.js';
import { IconTile, ServiceTile } from './Badges.jsx';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

const DOCS = 'https://github.com/blabhardwaj/keepsake#readme';

const PAGES = [
  ['/', 'Dashboard', 'grid', 'bg-blue-100 text-blue-700'],
  ['/report', 'Report an error', 'siren', 'bg-rose-100 text-rose-700'],
  ['/incidents', 'Incidents', 'history', 'bg-yellow-100 text-yellow-800'],
  ['/team', 'Team', 'info', 'bg-violet-100 text-violet-700'],
];

function PageLinks({ isOpen }) {
  return (
    <nav aria-label="Pages" className="flex flex-wrap gap-0.5 md:flex-col">
      {PAGES.map(([to, label, icon, color]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          title={label}
          className={({ isActive }) =>
            `nav-link max-md:px-2 ${isActive ? 'bg-ground' : ''}`
          }
        >
          <IconTile name={icon} className={`max-md:hidden ${color}`} />
          <span className={isOpen ? '' : 'md:sr-only'}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function ServiceLinks({ services, isOpen }) {
  if (!services.length) return null;
  return (
    <nav aria-label="Services" className="hidden flex-col gap-0.5 md:flex">
      {isOpen && <p className="text-faint px-2.5 pb-1 text-xs">Services</p>}
      {services.slice(0, 6).map((name) => (
        <Link
          key={name}
          to={`/incidents?service=${encodeURIComponent(name)}`}
          title={name}
          className="nav-link"
        >
          <ServiceTile name={name} />
          <span className={isOpen ? 'truncate' : 'sr-only'}>{name}</span>
        </Link>
      ))}
    </nav>
  );
}

function Person({ isOpen }) {
  const user = useAccount();
  if (!user) return null;
  const { name, workspace } = user;
  return (
    <Link
      to="/team"
      title="Team and account"
      className="border-line hover:bg-ground flex items-center gap-2.5 rounded-[0.875rem] border p-2"
    >
      <span className="bg-ink inline-flex size-8 flex-none items-center justify-center rounded-full text-xs font-semibold text-white">
        {initials(name)}
      </span>
      {isOpen && (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.8125rem] font-semibold">
            {name}
          </span>
          <span className="text-faint truncate text-xs">{workspace.name}</span>
        </span>
      )}
    </Link>
  );
}

function Brand({ isOpen, onToggle }) {
  const label = isOpen ? 'Collapse sidebar' : 'Expand sidebar';
  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <Link
        to="/"
        aria-label="keepsake"
        className="font-display flex items-center gap-2.5 p-1.5 text-xl font-bold"
      >
        <Logo />
        <span className={isOpen ? '' : 'md:hidden'}>keepsake</span>
      </Link>
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={onToggle}
        className="btn hidden size-8 min-h-8 rounded-[0.625rem] p-0 md:inline-flex"
      >
        <Icon name="panel" size={16} />
      </button>
    </div>
  );
}

function Finder({ isOpen, onSearch }) {
  return (
    <button
      type="button"
      aria-label="Find an incident"
      onClick={onSearch}
      className="border-line text-faint hidden min-h-9 items-center justify-center gap-2 rounded-xl border px-2.5 text-[0.8125rem] md:flex"
    >
      <Icon name="search" size={14} />
      {isOpen && <span className="flex-1 text-left">Find an incident</span>}
      {isOpen && (
        <kbd className="bg-ground rounded-md px-1.5 font-sans text-[0.6875rem]">
          Ctrl K
        </kbd>
      )}
    </button>
  );
}

export default function Sidebar({ services, onSearch }) {
  const [isOpen, setOpen] = useState(true);
  return (
    <aside
      className={`card flex flex-none flex-col gap-3.5 p-3 transition-[width] md:sticky md:top-2.5 md:h-[calc(100dvh-1.25rem)] md:overflow-y-auto ${isOpen ? 'md:w-62' : 'md:w-18'}`}
    >
      <Brand isOpen={isOpen} onToggle={() => setOpen(!isOpen)} />
      <Finder isOpen={isOpen} onSearch={onSearch} />
      <PageLinks isOpen={isOpen} />
      <ServiceLinks services={services} isOpen={isOpen} />
      <div className="mt-auto hidden flex-col gap-2 md:flex">
        <a href={DOCS} title="Documentation" className="nav-link">
          <IconTile name="book" className="bg-ground" />
          <span className={isOpen ? '' : 'sr-only'}>Documentation</span>
        </a>
        <Person isOpen={isOpen} />
      </div>
    </aside>
  );
}

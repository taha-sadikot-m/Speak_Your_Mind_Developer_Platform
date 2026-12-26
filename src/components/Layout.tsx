import React, { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { logout, getUser } from '../services/auth';
import { Icon, type IconName } from './ui';

type Item = { to: string; icon: IconName; label: string; short?: string };
const MANAGE: Item[] = [
  { to: '/dashboard', icon: 'squares-four', label: 'Dashboard', short: 'Home' },
  { to: '/sets', icon: 'folders', label: 'Question sets', short: 'Sets' },
  { to: '/sessions', icon: 'monitor-play', label: 'Interviews' },
  { to: '/progress-reports', icon: 'trend-up', label: 'Progress reports' },
];
const BUILD: Item[] = [
  { to: '/api-keys', icon: 'key', label: 'API keys' },
  { to: '/docs', icon: 'book-open', label: 'API reference', short: 'API docs' },
  { to: '/sandbox', icon: 'flask', label: 'Sandbox' },
];
const TABS = [MANAGE[0], MANAGE[1], MANAGE[2], BUILD[1]];

const NavItem: React.FC<Item & { compact?: boolean }> = ({ to, icon, label, short, compact }) => (
  <NavLink to={to}>
    {({ isActive }) => <><Icon name={icon} filled={isActive} /><span>{compact ? short ?? label : label}</span></>}
  </NavLink>
);

const Brand: React.FC = () => (
  <Link to="/dashboard" className="brand">
    <img src="/parliament/sym-logo.webp" alt="" width={38} height={39} />
    <span>Speak Your Mind<small>Developer portal</small></span>
  </Link>
);

const RailBody: React.FC = () => {
  const navigate = useNavigate();
  const user = getUser();
  const initials = (user?.full_name || 'Developer').split(/\s+/).map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <>
      <nav aria-label="Manage">{MANAGE.map((item) => <NavItem key={item.to} {...item} />)}</nav>
      <p className="rail-l">Build</p>
      <nav aria-label="Build">{BUILD.map((item) => <NavItem key={item.to} {...item} />)}</nav>
      <div className="me">
        <i aria-hidden="true">{initials}</i>
        <div>
          <b>{user?.full_name}</b>
          <span>{user?.organization_name}</span>
          <button type="button" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
        </div>
      </div>
    </>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const more = useRef<HTMLDialogElement>(null);
  const inMore = !TABS.some((tab) => pathname.startsWith(tab.to));

  useEffect(() => {
    more.current?.close();
    if (!window.location.hash) window.scrollTo(0, 0); // a link to one section scrolls itself
  }, [pathname]);

  return (
    <div className="frame">
      <a className="skip" href="#main">Skip to content</a>
      <aside className="rail"><Brand /><RailBody /></aside>
      <div className="topbar"><Brand /></div>
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>{children}</main>
      <nav className="tabs" aria-label="Main">
        {TABS.map((item) => <NavItem key={item.to} {...item} compact />)}
        <button type="button" aria-haspopup="dialog" aria-current={inMore ? 'page' : undefined} onClick={() => more.current?.showModal()}>
          <Icon name="list" /><span>More</span>
        </button>
      </nav>
      <dialog ref={more} className="dlg more" aria-label="Menu" onClick={(e) => { if (e.target === more.current) more.current?.close(); }}>
        <div className="rail">
          <RailBody />
          <button type="button" className="btn line" style={{ marginTop: 18 }} onClick={() => more.current?.close()}>Close menu</button>
        </div>
      </dialog>
    </div>
  );
};

export default Layout;

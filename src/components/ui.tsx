import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ICONS, type IconName } from './icons';

export type { IconName };

export const Icon: React.FC<{ name: IconName; filled?: boolean; className?: string }> = ({ name, filled = false, className = '' }) => {
  const shapes: readonly (readonly string[])[] = ICONS[name];
  return (
    <svg className={`ic ${className}`} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
      {(filled && shapes[1] ? shapes[1] : shapes[0]).map((d) => <path key={d} d={d} />)}
    </svg>
  );
};

export const Spinner: React.FC = () => <Icon name="circle-notch" className="spin" />;

/** Sets the browser tab title and draws the page heading. */
export const PageHead: React.FC<{ label?: string; title: string; children?: React.ReactNode; action?: React.ReactNode }> = ({ label, title, children, action }) => {
  useTitle(title);
  return (
    <header className="head">
      <div>
        {label && <p className="lab">{label}</p>}
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action && <div className="row">{action}</div>}
    </header>
  );
};

export const useTitle = (title: string) => {
  useEffect(() => { document.title = `${title} | SYM Developer Portal`; }, [title]);
};

export const Note: React.FC<{ tone?: 'bad' | 'good' | 'gold' | 'info'; children: React.ReactNode; className?: string }> = ({ tone = 'info', children, className = '' }) => (
  <div role={tone === 'bad' ? 'alert' : 'status'} className={`note ${tone === 'info' ? '' : tone} ${className}`}>
    <Icon name={tone === 'good' ? 'check-circle' : tone === 'info' ? 'info' : 'warning-circle'} />
    <div>{children}</div>
  </div>
);

/** The page could not load: say why and offer another go. */
export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="card empty">
    <img src="/parliament/art/no-connection.webp" alt="" />
    <h2>This page didn’t load</h2>
    <p>{message}</p>
    <div className="row"><button type="button" className="btn" onClick={onRetry}><Icon name="arrows-clockwise" /> Try again</button></div>
  </div>
);

export const Empty: React.FC<{ art?: string; title: string; children: React.ReactNode; action?: React.ReactNode }> = ({ art = 'empty-desk', title, children, action }) => (
  <div className="empty">
    <img src={`/parliament/art/${art}.webp`} alt="" />
    <h2>{title}</h2>
    <p>{children}</p>
    {action && <div className="row">{action}</div>}
  </div>
);

export const Skeleton: React.FC<{ heights: number[] }> = ({ heights }) => (
  <div className="stack" role="status" aria-label="Loading">
    {heights.map((height, i) => <div key={i} className="skel" style={{ height }} />)}
  </div>
);

export const CopyButton: React.FC<{ text: string; label?: string; what?: string }> = ({ text, label, what = 'to clipboard' }) => {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('done');
    } catch {
      setState('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  };
  const said = state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed' : label;
  return (
    <button type="button" className="quiet" onClick={copy} aria-label={state === 'idle' ? `Copy ${what}` : said}>
      <Icon name={state === 'done' ? 'check' : 'copy'} />
      {said && <span aria-live="polite">{said}</span>}
    </button>
  );
};

export const CopyLine: React.FC<{ text: string; what: string; children?: React.ReactNode }> = ({ text, what, children }) => (
  <div className="copyline"><code>{text}</code><CopyButton text={text} what={what} />{children}</div>
);

/* ── Status words ─────────────────────────────────────────────────────────── */
const STATUS: Record<string, [string, string]> = {
  PENDING: ['wait', 'Not started'],
  IN_PROGRESS: ['busy', 'In progress'],
  COMPLETED: ['good', 'Completed'],
  EXPIRED: ['', 'Expired'],
  ABORTED: ['bad', 'Left early'],
  PROCESSING: ['busy', 'Working on it'],
  DONE: ['good', 'Ready'],
  FAILED: ['bad', 'Failed'],
  STRONG_HIRE: ['good', 'Strong hire'],
  HIRE: ['good', 'Hire'],
  WEAK_HIRE: ['wait', 'Weak hire'],
  NO_HIRE: ['bad', 'No hire'],
  LIVE: ['good', 'Live'],
  SANDBOX: ['wait', 'Sandbox'],
};
export const statusLabel = (status: string, kind?: 'work') =>
  kind === 'work' && status === 'PENDING' ? 'Waiting' : STATUS[status]?.[1] ?? sentence(status);
/** `kind="work"` is for analysis and reports, where PENDING means queued rather than not started. */
export const Status: React.FC<{ value: string; kind?: 'work' }> = ({ value, kind }) => (
  <span className={`st ${STATUS[value]?.[0] ?? ''}`}>{statusLabel(value, kind)}</span>
);

export const sentence = (text: string) => {
  const words = text.replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const dayTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
export const minutes = (seconds: number) => {
  const total = Math.round(seconds);
  return [total >= 60 && `${Math.floor(total / 60)} min`, (total % 60 > 0 || total < 60) && `${total % 60} sec`].filter(Boolean).join(' ');
};
/** Scores can arrive as 7.199999: one decimal place at most. */
export const oneDecimal = (score: number) => Math.round(score * 10) / 10;

export const Meter: React.FC<{ value: number; tone?: string }> = ({ value, tone = '' }) => (
  <span className="meter" aria-hidden="true"><i className={tone} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></span>
);
export const scoreTone = (score: number) => (score >= 80 ? 'good' : score >= 60 ? 'warn' : 'bad');

/* ── "Are you sure?" ──────────────────────────────────────────────────────── */
interface Ask { title: string; body: React.ReactNode; action: string; danger?: boolean }
const AskContext = createContext<(ask: Ask) => Promise<boolean>>(async () => false);
export const useAsk = () => useContext(AskContext);

export const AskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ask, setAsk] = useState<Ask | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<(yes: boolean) => void>(() => {});
  const open = useCallback((next: Ask) => new Promise<boolean>((resolve) => {
    answer.current = resolve;
    setAsk(next);
    dialog.current?.showModal();
  }), []);
  const close = (yes: boolean) => {
    answer.current(yes);
    answer.current = () => {};
    dialog.current?.close();
  };
  return (
    <AskContext.Provider value={open}>
      {children}
      <dialog ref={dialog} className="dlg" aria-labelledby="ask-title" onClose={() => close(false)}>
        <h2 id="ask-title">{ask?.title}</h2>
        <p>{ask?.body}</p>
        <div className="row">
          <button type="button" className={`btn ${ask?.danger ? 'danger' : ''}`} onClick={() => close(true)}>{ask?.action}</button>
          <button type="button" className="btn line" onClick={() => close(false)}>Cancel</button>
        </div>
      </dialog>
    </AskContext.Provider>
  );
};

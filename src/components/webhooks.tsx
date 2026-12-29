import React, { useState } from 'react';
import { errorText, webhookApi } from '../services/api';
import { Icon, Note, Spinner, dayTime, plural } from './ui';

export interface Delivery {
  id: string; event: string; url: string; status: 'PENDING' | 'DELIVERED' | 'FAILED'; attempts: number;
  response_status: number | null; error: string; created_at: string; delivered_at: string | null; next_attempt_at: string | null;
}

export const EVENTS: [event: string, label: string, when: string][] = [
  ['interview.started', 'Interview started', 'The candidate has begun.'],
  ['interview.ended', 'Interview ended', 'Straight away, however it ended. The score isn’t ready yet.'],
  ['interview.completed', 'Results ready', 'The score, verdict and feedback are included.'],
  ['interview.analysis_failed', 'Analysis failed', 'We couldn’t score the answers. You can run it again.'],
  ['interview.expired', 'Link expired', 'The candidate didn’t start in time.'],
  ['progress_report.ready', 'Progress report ready', 'The coaching report is included.'],
];
export const eventLabel = (event: string) => EVENTS.find(([name]) => name === event)?.[1] ?? event;
/** What we suggest to someone setting up a webhook for the first time. */
const SUGGESTED = ['interview.ended', 'interview.completed', 'interview.analysis_failed'];

interface Hook { id: string; webhook_url: string | null; webhook_events: string[]; return_url: string | null }
const isWebAddress = (text: string) => /^https?:\/\/[^\s/]+/i.test(text);

export const WebhookSettings: React.FC<{ hook: Hook; onSaved: () => Promise<void>; onClose: () => void }> = ({ hook, onSaved, onClose }) => {
  const [url, setUrl] = useState(hook.webhook_url ?? '');
  const [events, setEvents] = useState(hook.webhook_url ? hook.webhook_events : SUGGESTED);
  const [back, setBack] = useState(hook.return_url ?? '');
  const [busy, setBusy] = useState<'' | 'save' | 'test'>('');
  const [error, setError] = useState('');
  const [test, setTest] = useState<Delivery | null>(null);
  const [saved, setSaved] = useState(false);

  const address = url.trim();
  const returnTo = back.trim();
  const hookChanged = address !== (hook.webhook_url ?? '') || (!!address && [...events].sort().join() !== [...hook.webhook_events].sort().join());
  const changed = hookChanged || returnTo !== (hook.return_url ?? '');
  const edit = (change: () => void) => { change(); setSaved(false); setTest(null); setError(''); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if ([address, returnTo].some((text) => text && !isWebAddress(text))) { setError('Enter the full address, starting with https://'); return; }
    if (address && !events.length) { setError('Choose at least one event.'); return; }
    setBusy('save'); setError(''); setTest(null);
    try {
      await webhookApi.save(hook.id, {
        webhook_url: address || null, webhook_events: address ? events : null, return_url: returnTo || null,
      });
      await onSaved();
      setSaved(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy('');
    }
  };
  const sendTest = async () => {
    setBusy('test'); setError(''); setSaved(false); setTest(null);
    try {
      setTest((await webhookApi.test(hook.id)).data.data);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy('');
    }
  };

  return (
    <form className="hookform" onSubmit={save} noValidate>
      <div className="form">
        <label className="fld"><span>Send candidates back to</span>
          <input className="in" type="url" inputMode="url" maxLength={500} value={back} onChange={(e) => edit(() => setBack(e.target.value))} placeholder="https://your-site.com/interview-done" />
          <small>The page candidates return to when their interview ends. We add the interview’s status to the address. Leave it empty to end on our page.</small>
        </label>
        <label className="fld"><span>Webhook: send events to</span>
          <input className="in" type="url" inputMode="url" maxLength={500} value={url} onChange={(e) => edit(() => setUrl(e.target.value))} placeholder="https://your-site.com/hooks/sym" />
          <small>Your server’s address. Leave it empty to send nothing.</small>
        </label>
        <fieldset className="picks" disabled={!address}>
          <legend>Tell me when</legend>
          {EVENTS.map(([event, label, when]) => (
            <label key={event}>
              <input type="checkbox" checked={events.includes(event)} onChange={(e) => edit(() => setEvents(e.target.checked ? [...events, event] : events.filter((x) => x !== event)))} />
              <span><b>{label}</b><small>{when}</small></span>
            </label>
          ))}
        </fieldset>
        {error && <Note tone="bad">{error}</Note>}
        {saved && <Note tone="good">Saved for new interviews made with this key. {hook.webhook_url && 'Send a test to check that your server accepts events.'}</Note>}
        {test && (test.status === 'DELIVERED'
          ? <Note tone="good">Your server accepted the test ({test.response_status}).</Note>
          : <Note tone="bad">The test didn’t get through. {test.error}</Note>)}
        <div className="row">
          <button type="submit" className="btn" disabled={!!busy || !changed}>{busy === 'save' && <Spinner />}Save</button>
          <button type="button" className="btn line" disabled={!!busy || changed || !hook.webhook_url} onClick={sendTest}>{busy === 'test' && <Spinner />}Send a test</button>
          <button type="button" className="quiet" onClick={onClose}>Close</button>
        </div>
      </div>
    </form>
  );
};

const STATE = { PENDING: ['wait', 'Trying again'], DELIVERED: ['good', 'Delivered'], FAILED: ['bad', 'Not delivered'] } as const;

/** What we told the developer's server about one interview, and whether it heard. */
export const Deliveries: React.FC<{ url: string; events: string[]; deliveries: Delivery[]; onChange: () => Promise<void> }> = ({ url, events, deliveries, onChange }) => {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const again = async (id: string) => {
    setBusy(id); setError('');
    try {
      await webhookApi.resend(id);
      await onChange();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy('');
    }
  };
  return (
    <section className="card flush">
      <div className="card-h"><h2>Webhook</h2><p>{events.length ? events.map(eventLabel).join(', ') : 'No events chosen'}</p></div>
      <div className="sect">
        <p className="hookurl"><code>{url}</code></p>
        {error && <Note tone="bad" className="mt-4">{error}</Note>}
        {deliveries.length === 0 ? <p className="fine" style={{ marginTop: 12 }}>Nothing has been sent in the last 30 days.</p> : (
          <ol className="sent">
            {deliveries.map((d) => {
              const first = d.status === 'PENDING' && !d.error;
              return (
                <li key={d.id}>
                  <div>
                    <p className="row"><b>{eventLabel(d.event)}</b><span className={`st ${first ? 'busy' : STATE[d.status][0]}`}>{first ? 'Sending' : STATE[d.status][1]}</span></p>
                    <p className="fine">
                      {dayTime(d.created_at)}{d.attempts > 1 && `, ${plural(d.attempts, 'try', 'tries')}`}
                      {d.error && `. ${d.error}`}{d.status === 'PENDING' && d.error && d.next_attempt_at && ` Next try: ${dayTime(d.next_attempt_at)}.`}
                    </p>
                  </div>
                  {d.status !== 'PENDING' && (
                    <button type="button" className="quiet" disabled={!!busy} onClick={() => again(d.id)} aria-label={`Send “${eventLabel(d.event)}” again`}>
                      {busy === d.id ? <Spinner /> : <Icon name="arrows-clockwise" />}Send again
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};

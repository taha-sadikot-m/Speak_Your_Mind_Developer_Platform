import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { BASE_URL, errorText, portalApi } from '../services/api';
import { getSandboxKey, setSandboxKey } from '../services/sandboxKey';
import { Highlight } from '../components/Code';
import { CopyButton, Icon, Note, PageHead, Spinner, useAsk } from '../components/ui';

interface KeyOption { id: string; label: string; key_prefix: string; mode: string; is_active: boolean }
interface SetOption { id: string; name: string; question_count: number }
interface Entry { id: number; at: Date; method: string; path: string; status: number | null; ms: number; text: string }
interface Endpoint {
  id: string; label: string; method: 'GET' | 'POST' | 'PUT' | 'DELETE'; path: string; auth: 'apikey' | 'jwt';
  desc: string; params: string[]; buildBody: (values: Record<string, string>) => string;
}

const roleFit = (v: Record<string, string>) => {
  if (!v.role_fit) return {};
  const roles = (v.roles || '').split(',').map((r) => r.trim()).filter(Boolean);
  return { role_fit: true, ...(roles.length ? { roles } : {}), ...(v.applied_for ? { applied_for: v.applied_for } : {}) };
};

/* ── Requests you can try ────────────────────────────── */
const ENDPOINTS: Endpoint[] = [
  {
    id: 'sets-list',
    label: 'List question sets',
    method: 'GET',
    path: '/api/v1/developer/sets/',
    auth: 'apikey',
    desc: 'Every question set on your account',
    params: [],
    buildBody: () => '',
  },
  {
    id: 'sets-create',
    label: 'Create a question set',
    method: 'POST',
    path: '/api/v1/developer/sets/',
    auth: 'apikey',
    desc: 'Add its questions with a second request',
    params: [],
    buildBody: () =>
      JSON.stringify(
        {
          name: 'Frontend Engineer Interview',
          description: 'Public API created set',
          logo_url: '',
          question_count_limit: 5,
          is_active: true,
        },
        null,
        2
      ),
  },
  {
    id: 'set-detail',
    label: 'Get one question set',
    method: 'GET',
    path: '/api/v1/developer/sets/:set_id/',
    auth: 'apikey',
    desc: 'One set with its questions',
    params: ['set_id'],
    buildBody: () => '',
  },
  {
    id: 'set-delete',
    label: 'Delete a question set',
    method: 'DELETE',
    path: '/api/v1/developer/sets/:set_id/',
    auth: 'apikey',
    desc: 'Only works for sets that haven’t been used',
    params: ['set_id'],
    buildBody: () => '',
  },
  {
    id: 'set-questions-list',
    label: 'List a set’s questions',
    method: 'GET',
    path: '/api/v1/developer/sets/:set_id/questions/',
    auth: 'apikey',
    desc: 'In the order candidates are asked',
    params: ['set_id'],
    buildBody: () => '',
  },
  {
    id: 'set-questions-replace',
    label: 'Replace a set’s questions',
    method: 'PUT',
    path: '/api/v1/developer/sets/:set_id/questions/',
    auth: 'apikey',
    desc: 'Swaps every question in the set for the ones you send',
    params: ['set_id'],
    buildBody: () =>
      JSON.stringify(
        {
          questions: [
            { text: 'Tell me about yourself.', question_type: 'BEHAVIORAL', order: 0, time_limit_seconds: 120 },
            { text: 'Explain event loop in JS.', question_type: 'TECHNICAL', order: 1, time_limit_seconds: 120 },
          ],
        },
        null,
        2
      ),
  },
  {
    id: 'create-session',
    label: 'Create an interview',
    method: 'POST',
    path: '/api/v1/developer/sessions/',
    auth: 'apikey',
    desc: 'Returns room_url, the link to give your candidate',
    params: ['set_id', 'candidate_name', 'candidate_email', 'role_fit', 'roles', 'applied_for', 'return_url', 'webhook_url'],
    buildBody: (v: Record<string, string>) => JSON.stringify({
      set_id:              v.set_id || '',
      candidate_name:      v.candidate_name || 'Alice Smith',
      candidate_email:     v.candidate_email || 'alice@example.com',
      candidate_metadata:  { source: 'sandbox' },
      ...roleFit(v),
      ...(v.return_url ? { return_url: v.return_url } : {}),
      ...(v.webhook_url ? { webhook_url: v.webhook_url, webhook_events: ['interview.ended', 'interview.completed'] } : {}),
      expiry_hours: 72,
    }, null, 2),
  },
  {
    id: 'bulk-sessions',
    label: 'Create interviews in bulk',
    method: 'POST',
    path: '/api/v1/developer/sessions/bulk/',
    auth: 'apikey',
    desc: 'Up to 100 candidates in one request',
    params: ['set_id', 'role_fit', 'roles', 'applied_for'],
    buildBody: (v: Record<string, string>) => JSON.stringify({
      set_id: v.set_id || '',
      expiry_hours: 72,
      ...roleFit(v),
      candidates: [
        { candidate_name: 'Alice Smith', candidate_email: 'alice@example.com', candidate_metadata: { student_id: '101' } },
        { candidate_name: 'Ravi Kumar', candidate_email: 'ravi@example.com', candidate_metadata: { student_id: '102' } },
      ],
    }, null, 2),
  },
  {
    id: 'sessions-list',
    label: 'List interviews and their status',
    method: 'GET',
    path: '/api/v1/developer/sessions/?limit=20',
    auth: 'apikey',
    desc: 'Where every interview stands, newest first',
    params: [],
    buildBody: () => '',
  },
  {
    id: 'session-status',
    label: 'Get interview status',
    method: 'GET',
    path: '/api/v1/developer/sessions/:room_id/',
    auth: 'apikey',
    desc: 'Its status, which question the candidate is on, and how it ended',
    params: ['room_id'],
    buildBody: () => '',
  },
  {
    id: 'get-analysis',
    label: 'Get results',
    method: 'GET',
    path: '/api/v1/developer/sessions/:room_id/analysis/',
    auth: 'apikey',
    desc: 'Score, verdict and feedback for a completed interview',
    params: ['room_id'],
    buildBody: () => '',
  },
  {
    id: 'run-analysis',
    label: 'Analyse an interview',
    method: 'POST',
    path: '/api/v1/developer/sessions/:room_id/run-analysis/',
    auth: 'apikey',
    desc: 'Set regenerate to true to replace existing results',
    params: ['room_id'],
    buildBody: () => JSON.stringify({ regenerate: false }, null, 2),
  },
  {
    id: 'get-transcript',
    label: 'Get transcript',
    method: 'GET',
    path: '/api/v1/developer/sessions/:room_id/transcript/',
    auth: 'apikey',
    desc: 'Every question and answer',
    params: ['room_id'],
    buildBody: () => '',
  },
  {
    id: 'progress-batch-create',
    label: 'Create progress reports',
    method: 'POST',
    path: '/api/v1/developer/progress-reports/',
    auth: 'apikey',
    desc: 'Coaching reports for 1 to 5 completed interviews',
    params: ['session_room_ids'],
    buildBody: (v: Record<string, string>) => {
      const ids = (v.session_room_ids || '').split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
      return JSON.stringify({ session_room_ids: ids }, null, 2);
    },
  },
  {
    id: 'progress-batch-poll',
    label: 'Check progress reports',
    method: 'GET',
    path: '/api/v1/developer/progress-reports/?batch_id=:batch_id',
    auth: 'apikey',
    desc: 'Repeat until every report is DONE or FAILED',
    params: ['batch_id'],
    buildBody: () => '',
  },
  {
    id: 'progress-delete',
    label: 'Delete a progress report',
    method: 'DELETE',
    path: '/api/v1/developer/progress-reports/:report_id/',
    auth: 'apikey',
    desc: 'Removes the report. The interview stays',
    params: ['report_id'],
    buildBody: () => '',
  },
  {
    id: 'progress-run',
    label: 'Write a progress report',
    method: 'POST',
    path: '/api/v1/developer/sessions/:room_id/progress-report/run/',
    auth: 'apikey',
    desc: 'Writes a new report for one interview',
    params: ['room_id'],
    buildBody: () => JSON.stringify({ regenerate: true }, null, 2),
  },
  {
    id: 'list-sessions',
    label: 'List interviews',
    method: 'GET',
    path: '/api/v1/dev-portal/sessions/',
    auth: 'jwt',
    desc: 'Every interview on your account',
    params: [],
    buildBody: () => '',
  },
  {
    id: 'list-sets',
    label: 'List question sets',
    method: 'GET',
    path: '/api/v1/dev-portal/sets/',
    auth: 'jwt',
    desc: 'Every question set on your account',
    params: [],
    buildBody: () => '',
  },
];

const GROUPS: [string, (e: Endpoint) => boolean][] = [
  ['Interviews', (e) => e.auth === 'apikey' && e.path.includes('/sessions/') && !e.path.includes('progress')],
  ['Question sets', (e) => e.auth === 'apikey' && e.path.includes('/sets/')],
  ['Progress reports', (e) => e.auth === 'apikey' && e.path.includes('progress-report')],
  ['Portal, using your sign-in', (e) => e.auth === 'jwt'],
];
const PARAMS: Record<string, { label: string; hint?: string; example?: string; optional?: boolean }> = {
  set_id: { label: 'Question set' },
  room_id: { label: 'Interview ID', hint: 'The room_id you got when creating the interview.' },
  report_id: { label: 'Report ID' },
  batch_id: { label: 'Batch ID', hint: 'The batch_id you got when creating the reports.' },
  candidate_name: { label: 'Candidate’s name', example: 'Alice Smith', optional: true },
  candidate_email: { label: 'Candidate’s email', example: 'alice@example.com', optional: true },
  role_fit: { label: 'Role fit', hint: 'Adds which role the candidate seems to suit to the results.', optional: true },
  roles: { label: 'Roles to compare (optional)', hint: '2 to 6, separated by commas. Leave it empty and we’ll suggest some.', example: 'Data Analyst, Sales Executive', optional: true },
  applied_for: { label: 'Role they applied for (optional)', example: 'Data Analyst', optional: true },
  return_url: { label: 'Return address (optional)', hint: 'Where the candidate goes when the interview ends.', example: 'https://your-site.com/interview-done', optional: true },
  webhook_url: { label: 'Webhook address (optional)', example: 'https://your-site.com/hooks/sym', optional: true },
  session_room_ids: { label: 'Interview IDs', hint: 'Up to 5 completed interviews, separated by commas.' },
};
let nextId = 0;

const Sandbox: React.FC = () => {
  const ask = useAsk();
  const [keys, setKeys] = useState<KeyOption[] | null>(null);
  const [sets, setSets] = useState<SetOption[]>([]);
  const [loadError, setLoadError] = useState('');
  const [key, setKey] = useState(getSandboxKey);
  const [ep, setEp] = useState<Endpoint>(() => ENDPOINTS.find((e) => e.id === 'create-session')!);
  const [values, setValues] = useState<Record<string, string>>({});
  const [ownBody, setOwnBody] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const [log, setLog] = useState<Entry[]>([]);
  const [active, setActive] = useState<Entry | null>(null);

  useEffect(() => {
    Promise.all([portalApi.get('/api-keys/'), portalApi.get('/sets/')])
      .then(([k, s]) => { setKeys(k.data.data || []); setSets(s.data.data || []); })
      .catch((err) => setLoadError(errorText(err)));
  }, []);

  const typed = key.trim();
  const known = useMemo(() => (typed.length >= 12 ? keys?.find((k) => typed.startsWith(k.key_prefix)) : undefined), [keys, typed]);
  const live = ep.auth === 'apikey' && (known ? known.mode === 'LIVE' : typed.startsWith('sym_live_'));
  const body = ownBody ?? ep.buildBody(values);
  const hasBody = ep.method === 'POST' || ep.method === 'PUT';

  const choose = (id: string) => {
    setEp(ENDPOINTS.find((e) => e.id === id)!);
    setValues(({ set_id = '', room_id = '' }) => ({ set_id, room_id })); // the two worth carrying between requests
    setOwnBody(null); setProblem('');
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = ep.params.find((p) => !PARAMS[p]?.optional && !values[p]?.trim());
    if (ep.auth === 'apikey' && !typed) { setProblem('Paste an API key first.'); return; }
    if (missing && !(ownBody !== null && !ep.path.includes(`:${missing}`))) { setProblem(`Fill in “${PARAMS[missing]?.label ?? missing}” first.`); return; }
    let data: unknown;
    if (hasBody) {
      try { data = JSON.parse(body || '{}'); } catch { setProblem('The request body isn’t valid JSON. Check for a missing comma, quote or bracket.'); return; }
    }
    setProblem('');
    if (ep.method === 'DELETE' || ep.method === 'PUT') {
      if (!(await ask({ title: `${ep.label}?`, body: 'The Sandbox sends real requests. This will change what’s saved on your account and can’t be undone.', action: 'Send request', danger: true }))) return;
    } else if (live && ep.method === 'POST') {
      if (!(await ask({ title: 'Send this with a Live key?', body: 'It will do the real thing, such as creating an interview that counts towards your limits.', action: 'Send request' }))) return;
    }

    const path = ep.path.replace(/:(\w+)/g, (_, name) => encodeURIComponent((values[name] ?? '').trim()));
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (ep.auth === 'apikey') headers['X-API-Key'] = typed;
    else headers.Authorization = `Bearer ${localStorage.getItem('dev_access_token') ?? ''}`;

    setSending(true);
    const start = performance.now();
    const entry: Entry = { id: nextId++, at: new Date(), method: ep.method, path, status: null, ms: 0, text: '' };
    try {
      const res = await axios({ method: ep.method, url: BASE_URL + path, headers, data, timeout: 120000, validateStatus: () => true });
      entry.status = res.status;
      entry.text = typeof res.data === 'string' ? res.data || '(empty response)' : JSON.stringify(res.data, null, 2);
      const room = res.data?.data?.room_id;
      if (typeof room === 'string') setValues((v) => ({ ...v, room_id: room }));
    } catch (err) {
      entry.text = errorText(err);
    }
    entry.ms = Math.round(performance.now() - start);
    setLog((all) => [entry, ...all].slice(0, 20));
    setActive(entry);
    setSending(false);
  };

  return (
    <div className="page">
      <PageHead label="Build" title="Sandbox">Send real requests to the API and see exactly what comes back, before you write any code.</PageHead>
      {loadError && <Note tone="bad" className="mb-4">{loadError}</Note>}
      <div className="bench">
        <form className="card form" onSubmit={send} noValidate>
          <label className="fld"><span>Request</span>
            <select className="in" value={ep.id} onChange={(e) => choose(e.target.value)}>
              {GROUPS.map(([name, belongs]) => <optgroup key={name} label={name}>{ENDPOINTS.filter(belongs).map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</optgroup>)}
            </select>
            <small>{ep.desc}.</small>
          </label>
          <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'start' }}><span className={`meth ${ep.method}`}>{ep.method}</span><code style={{ fontSize: 13.5, lineHeight: '22px', overflowWrap: 'anywhere', color: 'var(--ink)' }}>{ep.path}</code></div>

          {ep.auth === 'apikey' ? (
            <div className="fld">
              <label htmlFor="sandbox-key">API key</label>
              <input id="sandbox-key" className="in mono" type="password" autoComplete="off" spellCheck={false} placeholder="Paste the whole key" value={key} onChange={(e) => { setKey(e.target.value); setSandboxKey(e.target.value); setProblem(''); }} />
              {known ? <small><strong>{known.label}</strong>, {known.mode === 'LIVE' ? 'a Live key' : 'a Sandbox key'}{!known.is_active && '. It’s turned off, so requests will be refused'}.</small>
                : typed && keys ? <small>This doesn’t match any key on your account.</small>
                : <small>Forgotten when you close this tab. <Link className="link" to="/api-keys">Create a key</Link></small>}
            </div>
          ) : <Note>This request uses your sign-in, so it doesn’t need a key.</Note>}
          {live && <Note tone="gold">This is a Live key. Requests affect your real account.</Note>}

          {ep.params.filter((p) => (p !== 'roles' && p !== 'applied_for') || values.role_fit).map((p) => (p === 'role_fit' ? (
            <label key={p} className="tick">
              <input type="checkbox" checked={!!values.role_fit} onChange={(e) => setValues({ ...values, role_fit: e.target.checked ? 'true' : '' })} />
              <span><b>{PARAMS[p].label}</b><small>{PARAMS[p].hint}</small></span>
            </label>
          ) : (
            <label key={p} className={`fld ${p.startsWith('candidate_') ? 'half' : ''}`}><span>{PARAMS[p]?.label ?? p}</span>
              {p === 'set_id' && sets.length > 0 ? (
                <select className="in" value={values[p] || ''} onChange={(e) => setValues({ ...values, [p]: e.target.value })}>
                  <option value="">Choose a set</option>
                  {sets.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.question_count} questions)</option>)}
                </select>
              ) : <input className={`in ${p.endsWith('_id') || p.endsWith('_ids') ? 'mono' : ''}`} value={values[p] || ''} placeholder={PARAMS[p]?.example} onChange={(e) => setValues({ ...values, [p]: e.target.value })} />}
              {PARAMS[p]?.hint && <small>{PARAMS[p].hint}</small>}
            </label>
          )))}

          {hasBody && (
            <div className="fld">
              <div className="row" style={{ justifyContent: 'space-between' }}><label htmlFor="sandbox-body" style={{ font: '600 14px/1.35 var(--sans)', color: 'var(--ink)' }}>Request body</label>
                {ownBody !== null && <button type="button" className="quiet" onClick={() => setOwnBody(null)}>Undo my edits</button>}</div>
              <textarea id="sandbox-body" className="in mono" spellCheck={false} rows={Math.min(16, body.split('\n').length + 1)} value={body} onChange={(e) => { setOwnBody(e.target.value); setProblem(''); }} />
              {ownBody !== null && ep.params.length > 0 && <small>You’ve edited the body, so the fields above no longer change it.</small>}
            </div>
          )}
          {problem && <Note tone="bad">{problem}</Note>}
          <button type="submit" className="btn" disabled={sending}>{sending ? <><Spinner /> Sending…</> : <><Icon name="paper-plane-tilt" /> Send request</>}</button>
        </form>

        <section className="code" aria-label="Response">
          <div className="code-h">
            <span aria-live="polite">{active ? <><b className={active.status && active.status < 400 ? 'ok' : 'no-ok'}>{active.status ?? 'No answer'}</b> in {active.ms < 1000 ? `${active.ms} ms` : `${(active.ms / 1000).toFixed(1)} s`}</> : 'Response'}</span>
            {active && <CopyButton text={active.text} what="response" />}
          </div>
          <div className="out">
            {sending ? <div className="idle" role="status"><Spinner /><p>Waiting for the server</p></div>
              : active ? <pre className="wrap" tabIndex={0}>{active.status ? <Highlight code={active.text} lang="json" /> : active.text}</pre>
              : <div className="idle"><b>The answer appears here</b><p>Fill in the request and press Send.</p></div>}
          </div>
          {log.length > 1 && (
            <div className="hist" aria-label="Earlier requests">
              {log.map((entry) => (
                <button key={entry.id} type="button" aria-pressed={active?.id === entry.id} onClick={() => setActive(entry)}>
                  <span>{entry.method}</span><span className={entry.status && entry.status < 400 ? 'ok' : 'no-ok'}>{entry.status ?? '–'}</span><span>{entry.path.replace('/api/v1', '')}</span><span>{entry.at.toLocaleTimeString('en-GB')}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Sandbox;

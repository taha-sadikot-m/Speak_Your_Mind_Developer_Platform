import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiKeyApi, errorText } from '../services/api';
import { setSandboxKey } from '../services/sandboxKey';
import { CodeBlock } from '../components/Code';
import { WebhookSettings, eventLabel } from '../components/webhooks';
import { CopyLine, Empty, Icon, LoadError, Note, PageHead, Skeleton, Spinner, Status, day, dayTime, useAsk } from '../components/ui';

interface APIKey {
  id: string; label: string; key_prefix: string; mode: 'SANDBOX' | 'LIVE';
  is_active: boolean; requests_per_minute: number;
  requests_today: number; requests_this_month: number;
  last_used_at: string | null; created_at: string;
  webhook_url: string | null; webhook_events: string[]; return_url: string | null;
}
interface NewKey { key: string; webhook_secret: string; label: string }

const CreateForm: React.FC<{ onDone: (key: NewKey | null) => void }> = ({ onDone }) => {
  const [form, setForm] = useState({ label: '', mode: 'SANDBOX', requests_per_minute: 30 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim()) { setError('Give the key a name so you can recognise it later.'); return; }
    setError(''); setLoading(true);
    try {
      const { data } = (await apiKeyApi.create({ ...form, label: form.label.trim() })).data;
      onDone({ key: data.key, webhook_secret: data.webhook_secret, label: data.label });
    } catch (err) {
      setError(errorText(err));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="card rise">
      <h2 style={{ marginBottom: 18 }}>New API key</h2>
      {error && <Note tone="bad" className="mb-4">{error}</Note>}
      <div className="form">
        <label className="fld"><span>Name</span>
          <input autoFocus className="in" maxLength={100} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="For example, Recruitment website" />
        </label>
        <label className="fld half"><span>Type</span>
          <select className="in" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
            <option value="SANDBOX">Sandbox, for testing</option>
            <option value="LIVE">Live, for real interviews</option>
          </select>
          <small>{form.mode === 'LIVE' ? 'Creates real interviews that candidates can take.' : 'Returns practice interviews. The links open a test page.'}</small>
        </label>
        <label className="fld half"><span>Requests allowed each minute</span>
          <input className="in" type="number" min={1} max={600} required value={form.requests_per_minute} onChange={(e) => setForm({ ...form, requests_per_minute: +e.target.value })} />
          <small>Between 1 and 600.</small>
        </label>
        <div className="row">
          <button type="submit" className="btn" disabled={loading}>{loading ? <><Spinner /> Creating…</> : 'Create key'}</button>
          <button type="button" className="btn line" onClick={() => onDone(null)}>Cancel</button>
        </div>
      </div>
    </form>
  );
};

const NewKeyCard: React.FC<{ data: NewKey; onClose: () => void }> = ({ data, onClose }) => {
  const ask = useAsk();
  const close = async () => {
    if (await ask({ title: 'Have you saved both values?', body: 'We can’t show this key or webhook secret again. If you lose them, you’ll need to create a new key.', action: 'Yes, I’ve saved them' })) onClose();
  };
  return (
    <section className="card rise" style={{ boxShadow: '0 0 0 2px #d6a100, var(--shadow)' }}>
      <p className="lab">Save these now</p>
      <h2 style={{ margin: '6px 0 8px' }}>“{data.label}” is ready</h2>
      <p>This is the only time we’ll show these two values. Copy them somewhere safe, such as your password manager.</p>
      <div className="stack" style={{ margin: '20px 0', gap: 14 }}>
        <div className="fld"><span>API key</span><CopyLine text={data.key} what="API key" /></div>
        <div className="fld"><span>Webhook secret</span><CopyLine text={data.webhook_secret} what="webhook secret" /><small>Use it to check that a webhook really came from us.</small></div>
      </div>
      <div className="row">
        <button type="button" className="btn" onClick={close}>I’ve saved them</button>
        <Link className="btn line" to="/sandbox" onClick={() => setSandboxKey(data.key)}>Try it in the Sandbox</Link>
      </div>
    </section>
  );
};

const APIKeys: React.FC = () => {
  const ask = useAsk();
  const [keys, setKeys] = useState<APIKey[] | null>(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState('');
  const [creating, setCreating] = useState(false);
  const [made, setMade] = useState<NewKey | null>(null);
  const [hooking, setHooking] = useState('');

  const load = useCallback(() => {
    setError('');
    return apiKeyApi.list().then((r) => setKeys(r.data.data || [])).catch((err) => setError(errorText(err)));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const toggle = async (key: APIKey) => {
    if (key.is_active && !(await ask({
      title: `Turn off “${key.label}”?`,
      body: 'Anything using this key will stop working straight away. You can turn it back on later.',
      action: 'Turn off key', danger: true,
    }))) return;
    setBusy(key.id); setActionError('');
    try {
      await apiKeyApi.update(key.id, { is_active: !key.is_active });
      await load();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="page">
      <PageHead label="Build" title="API keys" action={!creating && !made && !!keys?.length && <button type="button" className="btn" onClick={() => setCreating(true)}><Icon name="plus" /> New key</button>}>
        Your server sends a key with every request so we know it’s you. Keep keys off websites and out of shared code.
      </PageHead>
      <div className="stack">
        {made && <NewKeyCard data={made} onClose={() => setMade(null)} />}
        {creating && <CreateForm onDone={(key) => { setCreating(false); if (key) { setMade(key); void load(); } }} />}
        {actionError && <Note tone="bad">{actionError}</Note>}
        {error ? <LoadError message={error} onRetry={load} />
          : !keys ? <Skeleton heights={[110, 110]} />
          : keys.length === 0 ? (!creating && !made && (
            <div className="card"><Empty art="telephone" title="No API keys yet" action={<button type="button" className="btn" onClick={() => setCreating(true)}>Create your first key</button>}>
              Start with a Sandbox key to test your code, then create a Live key when you’re ready for real candidates.
            </Empty></div>
          )) : (
            <section className="card flush">
              {keys.map((k) => (
                <article key={k.id} className={`keyrow ${k.is_active ? '' : 'off'}`}>
                  <div>
                    <div className="row"><h2 className="main">{k.label}</h2><Status value={k.mode} />{!k.is_active && <span className="st bad">Turned off</span>}</div>
                    <code title="Only the first characters are kept">{k.key_prefix}••••••••••••</code>
                  </div>
                  <button type="button" className={`quiet ${k.is_active ? 'warn' : ''}`} disabled={busy === k.id} onClick={() => toggle(k)}>
                    {busy === k.id ? <Spinner /> : <Icon name="power" />}{k.is_active ? 'Turn off' : 'Turn on'}
                  </button>
                  <dl className="use">
                    <div><dt>Requests today</dt><dd>{k.requests_today}</dd></div>
                    <div><dt>This month</dt><dd>{k.requests_this_month}</dd></div>
                    <div><dt>Limit</dt><dd>{k.requests_per_minute} a minute</dd></div>
                    <div><dt>Last used</dt><dd>{k.last_used_at ? dayTime(k.last_used_at) : 'Never'}</dd></div>
                    <div><dt>Created</dt><dd>{day(k.created_at)}</dd></div>
                  </dl>
                  <div className="hook">
                    <div>
                      <p className="fine">When an interview ends</p>
                      {!k.webhook_url && !k.return_url && <p>Not set up. We can tell your server, and send the candidate back to your site.</p>}
                      {k.return_url && <p>Candidates go to <code>{k.return_url}</code></p>}
                      {k.webhook_url && <><p>Events go to <code>{k.webhook_url}</code></p><p className="fine">{k.webhook_events.map(eventLabel).join(', ')}</p></>}
                    </div>
                    {hooking !== k.id && <button type="button" className="btn line small" onClick={() => setHooking(k.id)}>{k.webhook_url || k.return_url ? 'Change or test' : 'Set up'}</button>}
                    {hooking === k.id && <WebhookSettings hook={k} onSaved={load} onClose={() => setHooking('')} />}
                  </div>
                </article>
              ))}
            </section>
          )}
        <CodeBlock code={{ curl: 'curl https://api.symedu.in/api/v1/developer/sets/ \\\n  -H "X-API-Key: sym_live_your_key_here"' }} />
        <p className="fine">Send your key in the <code className="ic-code">X-API-Key</code> header. <Link className="link" to="/docs#auth">Read about authentication</Link></p>
      </div>
    </div>
  );
};

export default APIKeys;

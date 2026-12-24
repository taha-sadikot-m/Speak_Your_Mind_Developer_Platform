import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { errorText, setApi } from '../services/api';
import { Empty, Icon, LoadError, Meter, Note, PageHead, Skeleton, Spinner, useAsk } from '../components/ui';

export interface SetInfo { name: string; description: string; logo_url: string; question_count_limit: number; max_leaves: number }
interface QuestionSet extends SetInfo { id: string; is_active: boolean; question_count: number; created_at: string }

/** Used to create a set and to edit one. */
export const SetForm: React.FC<{ title: string; start: SetInfo; action: string; onSave: (info: SetInfo) => Promise<void>; onCancel: () => void }> = ({ title, start, action, onSave, onCancel }) => {
  const [form, setForm] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Give the set a name.'); return; }
    setError(''); setSaving(true);
    try {
      await onSave({ ...form, name: form.name.trim() });
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} className="card rise">
      <h2 style={{ marginBottom: 18 }}>{title}</h2>
      {error && <Note tone="bad" className="mb-4">{error}</Note>}
      <div className="form">
        <label className="fld"><span>Name</span><input autoFocus className="in" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="For example, Graduate trainee interview" /></label>
        <label className="fld"><span>Description (optional)</span><textarea className="in" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Who this interview is for" /></label>
        <label className="fld half"><span>Most questions allowed</span><input className="in" type="number" min={1} required value={form.question_count_limit} onChange={(e) => setForm({ ...form, question_count_limit: +e.target.value })} /></label>
        <label className="fld half"><span>Logo web address (optional)</span><input className="in" type="url" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://…/logo.png" /></label>
        <label className="fld"><span>If a candidate leaves the interview page</span>
          <select className="in" value={form.max_leaves} onChange={(e) => setForm({ ...form, max_leaves: +e.target.value })}>
            {[...new Set([0, 1, 2, 3, 5, form.max_leaves])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n === 0 ? 'Record it, but let them carry on' : n === 1 ? 'End the interview the first time' : `End the interview the ${{ 2: 'second', 3: 'third', 5: 'fifth' }[n] ?? `${n}th`} time`}</option>)}
          </select>
          <small>Candidates are told this before they start. You’ll see every time they leave, whichever you choose.</small></label>
        <div className="row">
          <button type="submit" className="btn" disabled={saving}>{saving ? <><Spinner /> Saving…</> : action}</button>
          <button type="button" className="btn line" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </form>
  );
};

const QuestionSets: React.FC = () => {
  const navigate = useNavigate();
  const ask = useAsk();
  const [sets, setSets] = useState<QuestionSet[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => {
    setError('');
    return setApi.list().then((res) => setSets(res.data.data || [])).catch((err) => setError(errorText(err)));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const remove = async (s: QuestionSet) => {
    if (!(await ask({ title: `Delete “${s.name}”?`, body: 'The set and its questions will be deleted. This can’t be undone.', action: 'Delete set', danger: true }))) return;
    setActionError('');
    try {
      await setApi.delete(s.id);
      await load();
    } catch (err) {
      const crashed = axios.isAxiosError(err) && err.response?.status === 500;
      setActionError(crashed ? `“${s.name}” couldn’t be deleted. A set that has already been used for interviews has to stay. Open it and turn it off instead.` : errorText(err));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="page">
      <PageHead label="Manage" title="Question sets" action={!creating && !!sets?.length && <button type="button" className="btn" onClick={() => setCreating(true)}><Icon name="plus" /> New set</button>}>
        A set is the list of questions a candidate is asked. Choose one each time you create an interview.
      </PageHead>
      <div className="stack">
        {actionError && <Note tone="bad">{actionError}</Note>}
        {creating && <SetForm title="New question set" start={{ name: '', description: '', logo_url: '', question_count_limit: 5, max_leaves: 3 }} action="Create and add questions" onCancel={() => setCreating(false)}
          onSave={async (info) => { const res = await setApi.create({ ...info }); navigate(`/sets/${res.data.data.id}`); }} />}
        {error ? <LoadError message={error} onRetry={load} /> : !sets ? <Skeleton heights={[184, 184]} /> : sets.length === 0 ? (!creating && (
          <div className="card"><Empty title="No question sets yet" action={<button type="button" className="btn" onClick={() => setCreating(true)}>Create your first set</button>}>Write the questions once, then use the set for as many candidates as you like.</Empty></div>
        )) : (
          <div className="sets">
            {sets.map((s) => (
              <article key={s.id} className="card set">
                <div className="set-t"><h2><Link to={`/sets/${s.id}`}>{s.name}</Link></h2>{!s.is_active && <span className="st">Turned off</span>}</div>
                {s.description && <p className="fine">{s.description}</p>}
                <footer>
                  <p><span><strong>{s.question_count}</strong> of {s.question_count_limit} questions</span>
                    <button type="button" className="quiet warn" aria-label={`Delete ${s.name}`} title="Delete" onClick={() => remove(s)}><Icon name="trash" /></button></p>
                  <Meter value={s.question_count_limit > 0 ? (s.question_count / s.question_count_limit) * 100 : 0} />
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionSets;

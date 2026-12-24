import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorText, setApi } from '../services/api';
import { CopyLine, Empty, Icon, LoadError, Meter, Note, PageHead, Skeleton, Spinner, plural, sentence, useAsk } from '../components/ui';
import { SetForm, type SetInfo } from './QuestionSets';

interface Question { key: number; text: string; question_type: string; time_limit_seconds: number }
interface QuestionSet extends SetInfo { id: string; is_active: boolean; questions: (Omit<Question, 'key'> & { id: string; order: number })[] }
const TYPES = ['BEHAVIORAL', 'TECHNICAL', 'SITUATIONAL', 'CUSTOM'];
let nextKey = 0;
const withKeys = (list: QuestionSet['questions']): Question[] =>
  [...list].sort((a, b) => a.order - b.order).map(({ text, question_type, time_limit_seconds }) => ({ key: nextKey++, text, question_type, time_limit_seconds }));

const SetDetail: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const ask = useAsk();
  const navigate = useNavigate();
  const [set, setSet] = useState<QuestionSet | null>(null);
  const [loadError, setLoadError] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [changed, setChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const focusKey = useRef<number | null>(null);

  const load = useCallback(() => {
    setLoadError('');
    setApi.get(id)
      .then((res) => { setSet(res.data.data); setQuestions(withKeys(res.data.data.questions)); setChanged(false); })
      .catch((err) => setLoadError(errorText(err, 'We couldn’t find this question set.')));
  }, [id]);
  useEffect(load, [load]);

  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);

  const edit = (next: Question[]) => { setQuestions(next); setChanged(true); setSaved(false); };
  const update = (i: number, part: Partial<Question>) => edit(questions.map((q, n) => (n === i ? { ...q, ...part } : q)));
  const move = (i: number, by: number) => {
    const next = [...questions];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    edit(next);
  };
  const add = () => {
    const question = { key: nextKey++, text: '', question_type: 'BEHAVIORAL', time_limit_seconds: 120 };
    focusKey.current = question.key;
    edit([...questions, question]);
  };

  const save = async () => {
    const empty = questions.findIndex((q) => !q.text.trim());
    if (empty !== -1) { setError(`Question ${empty + 1} is empty. Write it or remove it, then save.`); return; }
    const badTime = questions.findIndex((q) => !(q.time_limit_seconds >= 10 && q.time_limit_seconds <= 600));
    if (badTime !== -1) { setError(`Question ${badTime + 1} needs a time limit between 10 and 600 seconds.`); return; }
    setError(''); setSaving(true);
    try {
      await setApi.replaceQuestions(id, questions.map(({ key: _key, ...q }, order) => ({ ...q, text: q.text.trim(), order })));
      setChanged(false); setSaved(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const back = (
    <Link to="/sets" className="back" onClick={async (e) => {
      if (!changed) return;
      e.preventDefault();
      if (await ask({ title: 'Leave without saving?', body: 'Your changes to these questions will be lost.', action: 'Leave without saving', danger: true })) navigate('/sets');
    }}><Icon name="arrow-left" /> Question sets</Link>
  );

  if (loadError) return <div className="page">{back}<LoadError message={loadError} onRetry={load} /></div>;
  if (!set) return <div className="page"><Skeleton heights={[90, 150, 150, 150]} /></div>;

  const toggle = async () => {
    if (set.is_active && !(await ask({ title: `Turn off “${set.name}”?`, body: 'You won’t be able to create new interviews with this set until you turn it back on.', action: 'Turn off set' }))) return;
    try {
      const res = await setApi.update(id, { is_active: !set.is_active });
      setSet({ ...set, is_active: res.data.data.is_active });
      setError('');
    } catch (err) {
      setError(errorText(err));
    }
  };
  const full = questions.length >= set.question_count_limit;

  return (
    <div className="page">
      {back}
      <PageHead title={set.name} action={!editing && <>
        <button type="button" className="btn line" onClick={() => setEditing(true)}><Icon name="pencil-simple" /> Edit details</button>
        <button type="button" className="btn line" onClick={toggle}><Icon name="power" />{set.is_active ? 'Turn off' : 'Turn on'}</button>
      </>}>{set.description || undefined}</PageHead>
      <div className="stack">
        {editing && <SetForm title="Edit details" action="Save details" onCancel={() => setEditing(false)}
          start={{ name: set.name, description: set.description, logo_url: set.logo_url || '', question_count_limit: set.question_count_limit, max_leaves: set.max_leaves ?? 3 }}
          onSave={async (info) => { const res = await setApi.update(id, { ...info }); setSet({ ...set, ...res.data.data, questions: set.questions }); setEditing(false); }} />}
        {!set.is_active && <Note tone="gold">This set is turned off, so it can’t be used for new interviews.</Note>}
        <div className="board">
        <div className="stack">
        {questions.length === 0 && <div className="card"><Empty title="No questions yet" action={<button type="button" className="btn" onClick={add}><Icon name="plus" /> Add a question</button>}>Candidates are asked these in order, one at a time.</Empty></div>}
        {questions.length > 0 && (
          <ol className="qs">
            {questions.map((q, i) => (
              <li key={q.key} className="card qedit">
                <span className="no" aria-hidden="true">{i + 1}</span>
                <textarea className="in" rows={2} aria-label={`Question ${i + 1}`} value={q.text} placeholder="Type your question"
                  ref={(el) => { if (el && focusKey.current === q.key) { focusKey.current = null; el.focus(); } }}
                  onChange={(e) => update(i, { text: e.target.value })} />
                <div className="tools">
                  <select className="in" aria-label="Question type" value={q.question_type} onChange={(e) => update(i, { question_type: e.target.value })}>
                    {TYPES.map((t) => <option key={t} value={t}>{sentence(t)}</option>)}
                  </select>
                  <label>Time to answer <input className="in" style={{ width: 88 }} type="number" min={10} max={600} value={q.time_limit_seconds || ''} onChange={(e) => update(i, { time_limit_seconds: +e.target.value })} /> seconds</label>
                  <span className="row" style={{ gap: 0, marginLeft: 'auto' }}>
                    <button type="button" className="quiet" aria-label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="arrow-up" /></button>
                    <button type="button" className="quiet" aria-label={`Move question ${i + 1} down`} disabled={i === questions.length - 1} onClick={() => move(i, 1)}><Icon name="arrow-down" /></button>
                    <button type="button" className="quiet warn" aria-label={`Remove question ${i + 1}`} onClick={() => edit(questions.filter((_, n) => n !== i))}><Icon name="trash" /></button>
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
        {questions.length > 0 && (full
          ? <p className="fine" style={{ textAlign: 'center' }}>This set is full. To add more, raise the number of questions in Edit details.</p>
          : <button type="button" className="addq" onClick={add}><Icon name="plus" /> Add a question</button>)}
        {error && <Note tone="bad">{error}</Note>}
        </div>
        <aside className="card flush">
          <div className="card-h"><h2>This set</h2><span className={`st ${set.is_active ? 'good' : ''}`}>{set.is_active ? 'In use' : 'Turned off'}</span></div>
          <div className="fill">
            <dl className="quota"><div>
              <dt>Questions<span>{questions.length} of {set.question_count_limit}</span></dt>
              <dd><Meter value={set.question_count_limit > 0 ? (questions.length / set.question_count_limit) * 100 : 0} /></dd>
            </div></dl>
            <div className="fld"><span>Set ID</span><CopyLine text={set.id} what="set ID" /><small>Send this as <code className="ic-code">set_id</code> when you create an interview.</small></div>
          </div>
        </aside>
        </div>
      </div>
      {(changed || saving || saved) && (
        <div className="savebar" role="status">
          {changed || saving ? <span>You have unsaved changes</span> : <span className="row"><Icon name="check" /> Saved. {plural(questions.length, 'question')} in this set.</span>}
          {(changed || saving) && <button type="button" className="btn small" disabled={saving} onClick={save}>{saving ? <><Spinner /> Saving…</> : <><Icon name="floppy-disk" /> Save questions</>}</button>}
        </div>
      )}
    </div>
  );
};

export default SetDetail;

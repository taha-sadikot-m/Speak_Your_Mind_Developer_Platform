import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { errorText, sessionApi } from '../services/api';
import { Empty, Icon, LoadError, PageHead, Skeleton, Status, dayTime, plural, statusLabel } from '../components/ui';

interface Session {
  room_id: string; set_name: string; candidate_name: string; candidate_email: string; status: string;
  overall_score: number | null; verdict: string | null; times_left_page?: number; analysis_status: string; created_at: string;
}
const STATUSES = ['COMPLETED', 'IN_PROGRESS', 'PENDING', 'EXPIRED', 'ABORTED'];
const STEP = 50;

const Sessions: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useSearchParams();
  const filter = STATUSES.includes(query.get('status') ?? '') ? query.get('status')! : '';
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(STEP);

  const load = useCallback(() => {
    setError('');
    sessionApi.list().then((res) => setSessions(res.data.data || [])).catch((err) => setError(errorText(err)));
  }, []);
  useEffect(load, [load]);

  const visible = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (sessions ?? []).filter((s) => (!filter || s.status === filter)
      && (!words || [s.candidate_name, s.candidate_email, s.set_name, s.room_id].some((v) => v?.toLowerCase().includes(words))));
  }, [sessions, filter, search]);

  const choose = (status: string) => { setQuery(status ? { status } : {}, { replace: true }); setShown(STEP); };

  return (
    <div className="page">
      <PageHead label="Results" title="Interviews">Every interview created with your API keys. Open one to read the answers, score and feedback.</PageHead>
      {error ? <LoadError message={error} onRetry={load} /> : !sessions ? <Skeleton heights={[50, 420]} /> : sessions.length === 0 ? (
        <div className="card"><Empty title="No interviews yet" action={<><Link className="btn" to="/sandbox">Try it in the Sandbox</Link><Link className="btn line" to="/docs#create">Read the API reference</Link></>}>
          Interviews are created through the API. Send one request and you’ll get a link to give your candidate. Practice interviews made with a Sandbox key aren’t listed here.
        </Empty></div>
      ) : (
        <>
          <div className="filters">
            <div className="in-wrap"><Icon name="magnifying-glass" /><input className="in" type="search" aria-label="Search interviews" placeholder="Name, email or question set" value={search} onChange={(e) => { setSearch(e.target.value); setShown(STEP); }} /></div>
            <div className="chips" role="group" aria-label="Filter by status">
              <button type="button" className="chip" aria-pressed={!filter} onClick={() => choose('')}>All<span>{sessions.length}</span></button>
              {STATUSES.map((status) => {
                const n = sessions.filter((s) => s.status === status).length;
                return (n > 0 || filter === status) && <button key={status} type="button" className="chip" aria-pressed={filter === status} onClick={() => choose(status)}>{statusLabel(status)}<span>{n}</span></button>;
              })}
            </div>
          </div>
          {visible.length === 0 ? (
            <div className="card"><Empty title="Nothing matches" action={<button type="button" className="btn line" onClick={() => { setSearch(''); choose(''); }}>Clear search and filter</button>}>Try a different name, or choose another status.</Empty></div>
          ) : (
            <section className="card flush">
              <table className="tbl stackable">
                <thead><tr><th>Candidate</th><th>Question set</th><th>Status</th><th className="num">Score</th><th>Verdict</th><th>Created</th></tr></thead>
                <tbody>
                  {visible.slice(0, shown).map((s) => (
                    <tr key={s.room_id} className="go" onClick={(e) => { if (!(e.target as Element).closest('a') && !window.getSelection()?.toString()) navigate(`/sessions/${s.room_id}`); }}>
                      <td><Link className="main" to={`/sessions/${s.room_id}`}>{s.candidate_name}</Link><small>{s.candidate_email}</small></td>
                      <td data-l="Question set">{s.set_name}</td>
                      <td data-l="Status"><Status value={s.status} />{!!s.times_left_page && <small>Left the page {plural(s.times_left_page, 'time')}</small>}</td>
                      <td data-l="Score" className="num"><strong>{s.overall_score ?? '–'}</strong></td>
                      <td data-l="Verdict">
                        {s.verdict ? <Status value={s.verdict} />
                          : s.status !== 'COMPLETED' ? '–'
                          : s.analysis_status === 'FAILED' ? <span className="st bad">Analysis failed</span>
                          : s.analysis_status === 'DONE' ? '–' : <span className="st busy">Being analysed</span>}
                      </td>
                      <td data-l="Created">{dayTime(s.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {visible.length > shown && <div className="row" style={{ justifyContent: 'center', marginTop: 20 }}><button type="button" className="btn line" onClick={() => setShown((n) => n + STEP)}>Show more ({visible.length - shown} left)</button></div>}
        </>
      )}
    </div>
  );
};

export default Sessions;

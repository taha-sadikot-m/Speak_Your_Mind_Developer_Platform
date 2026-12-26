import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { errorText, progressReportApi, sessionApi } from '../services/api';
import CoachReport from '../components/CoachReport';
import { Empty, Icon, LoadError, Note, PageHead, Skeleton, Spinner, Status, dayTime, minutes, plural, useAsk } from '../components/ui';

interface Row {
  id: string; batch_id: string; room_id: string; status: string; interview_duration_seconds: number | null;
  generated_at: string | null; created_at: string; error_message?: string;
}
interface Session { room_id: string; candidate_name: string; set_name: string; status: string; completed_at: string | null; created_at: string; overall_score: number | null }
const MOST = 5;
const running = (r: Row) => r.status === 'PENDING' || r.status === 'PROCESSING';

const ProgressReports: React.FC = () => {
  const ask = useAsk();
  const prefilled = (useLocation().state as { prefilled?: string[] } | null)?.prefilled;
  const [sessions, setSessions] = useState<Session[]>([]);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [picked, setPicked] = useState<string[]>(prefilled ?? []);
  const [choosing, setChoosing] = useState(!!prefilled?.length);
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState('');
  const [reports, setReports] = useState<Record<string, Record<string, unknown> | 'loading'>>({});

  const refresh = useCallback(() => progressReportApi.list().then((res) => setRows(res.data.data || [])), []);
  const load = useCallback(() => {
    setLoadError('');
    Promise.all([refresh(), sessionApi.list().then((res) => setSessions(res.data.data || []))]).catch((err) => setLoadError(errorText(err)));
  }, [refresh]);
  useEffect(load, [load]);

  const busy = rows?.some(running) ?? false;
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => { refresh().catch(() => {}); }, 4000);
    return () => window.clearInterval(timer);
  }, [busy, refresh]);

  const byRoom = useMemo(() => new Map(sessions.map((s) => [s.room_id, s])), [sessions]);
  const choices = useMemo(() => {
    const text = search.trim().toLowerCase();
    return sessions.filter((s) => s.status === 'COMPLETED' && (!text || [s.candidate_name, s.set_name, s.room_id].some((v) => v.toLowerCase().includes(text))))
      .sort((a, b) => Number(picked.includes(b.room_id)) - Number(picked.includes(a.room_id)) || (b.completed_at ?? b.created_at).localeCompare(a.completed_at ?? a.created_at));
    // Chosen rows move to the top only when the list opens or the search changes, so they don't jump under the pointer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions, search, choosing]);
  const batches = useMemo(() => {
    const groups = new Map<string, Row[]>();
    for (const row of rows ?? []) groups.set(row.batch_id, [...(groups.get(row.batch_id) ?? []), row]);
    return [...groups.values()];
  }, [rows]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSending(true);
    try {
      await progressReportApi.generate(picked);
      setPicked([]); setChoosing(false); setSearch('');
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  };
  const read = async (row: Row) => {
    if (openId === row.id) { setOpenId(''); return; }
    setOpenId(row.id); setError('');
    if (reports[row.id]) return;
    setReports((all) => ({ ...all, [row.id]: 'loading' }));
    try {
      const { report } = (await progressReportApi.get(row.id)).data.data;
      setReports((all) => ({ ...all, [row.id]: report ?? {} }));
    } catch (err) {
      setReports(({ [row.id]: _gone, ...rest }) => rest);
      setOpenId(''); setError(errorText(err));
    }
  };
  const remove = async (row: Row) => {
    const name = byRoom.get(row.room_id)?.candidate_name;
    if (!(await ask({ title: 'Delete this report?', body: `The progress report${name ? ` for ${name}` : ''} will be deleted. This can’t be undone. The interview itself stays.`, action: 'Delete report', danger: true }))) return;
    setError('');
    try {
      await progressReportApi.delete(row.id);
      setRows((all) => (all ?? []).filter((r) => r.id !== row.id));
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="page">
      <PageHead label="Results" title="Progress reports" action={!choosing && rows && rows.length > 0 && <button type="button" className="btn" onClick={() => setChoosing(true)}><Icon name="plus" /> New report</button>}>
        Coaching reports your candidates can read. Choose several interviews by the same person to see how they changed over time.
      </PageHead>
      {loadError ? <LoadError message={loadError} onRetry={load} /> : !rows ? <Skeleton heights={[120, 120]} /> : (
        <div className="stack">
          {choosing && (
            <form className="card flush rise" onSubmit={create}>
              <div className="card-h">
                <div><h2>Choose completed interviews</h2><p className="fine">Up to {MOST}. Each one gets its own report.</p></div>
                <div className="in-wrap" style={{ flex: '0 1 300px' }}><Icon name="magnifying-glass" /><input className="in" type="search" aria-label="Search completed interviews" placeholder="Name or question set" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              </div>
              {choices.length === 0 ? <p style={{ padding: 24 }}>{search ? 'No completed interviews match.' : 'You don’t have any completed interviews yet.'}</p> : (
                <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                  <table className="tbl"><tbody>
                    {choices.map((s) => {
                      const on = picked.includes(s.room_id);
                      return (
                        <tr key={s.room_id}><td>
                          <label className="row" style={{ flexWrap: 'nowrap', gap: 16, cursor: 'pointer' }}>
                            <input type="checkbox" style={{ width: 22, height: 22, accentColor: '#012a6c', flex: 'none' }} checked={on} disabled={!on && picked.length >= MOST}
                              onChange={() => setPicked(on ? picked.filter((id) => id !== s.room_id) : [...picked, s.room_id])} />
                            <span className="pick"><span><span className="main">{s.candidate_name}</span><small>{s.set_name}</small></span>
                              <span className="fine">{dayTime(s.completed_at ?? s.created_at)}</span></span>
                          </label>
                        </td></tr>
                      );
                    })}
                  </tbody></table>
                </div>
              )}
              <div className="sect row">
                <button type="submit" className="btn" disabled={sending || picked.length === 0}>{sending ? <><Spinner /> Starting…</> : picked.length > 1 ? `Write ${picked.length} reports` : 'Write report'}</button>
                <button type="button" className="btn line" onClick={() => { setChoosing(false); setPicked([]); }}>Cancel</button>
                <span className="fine" aria-live="polite">{picked.length} of {MOST} chosen</span>
              </div>
            </form>
          )}
          {error && <Note tone="bad">{error}</Note>}
          {rows.length === 0 && !choosing && (
            <div className="card"><Empty title="No progress reports yet" action={<button type="button" className="btn" onClick={() => setChoosing(true)}>Write the first one</button>}>Pick one or more completed interviews and we’ll write a coaching report for each.</Empty></div>
          )}
          {batches.map((batch) => (
            <section key={batch[0].batch_id} className="card flush">
              <div className="card-h"><h2>{dayTime(batch[0].created_at)}</h2><p>{batch.some(running) ? <span className="row"><Spinner /> Writing, about a minute</span> : plural(batch.length, 'report')}</p></div>
              {batch.map((row, i) => {
                const s = byRoom.get(row.room_id);
                const report = reports[row.id];
                return (
                  <div key={row.id} style={i ? { borderTop: '1px solid var(--rule)' } : undefined}>
                    <div className="card-h" style={{ margin: 0, padding: '16px 24px' }}>
                      <div className="tbl" style={{ flex: '1 1 260px', width: 'auto' }}>
                        <Link className="main" to={`/sessions/${row.room_id}`}>{s?.candidate_name ?? row.room_id}</Link>
                        <small>{[s?.set_name, row.interview_duration_seconds != null && `${minutes(row.interview_duration_seconds)} long`].filter(Boolean).join(', ')}</small>
                        {row.error_message && <p className="fine" style={{ color: 'var(--wax-ink)' }}>{row.error_message}</p>}
                      </div>
                      <div className="row">
                        {row.status === 'DONE' ? <button type="button" className="btn line small" aria-expanded={openId === row.id} onClick={() => read(row)}>{report === 'loading' && <Spinner />}{openId === row.id && report !== 'loading' ? 'Hide report' : 'Read report'}</button> : <Status value={row.status} kind="work" />}
                        <button type="button" className="quiet warn" title="Delete" aria-label={`Delete report${s ? ` for ${s.candidate_name}` : ''}`} onClick={() => remove(row)}><Icon name="trash" /></button>
                      </div>
                    </div>
                    {openId === row.id && report && report !== 'loading' && <div style={{ borderTop: '1px solid var(--rule)' }}><CoachReport report={report} /></div>}
                  </div>
                );
              })}
            </section>
          ))}
          <p className="fine">You can also create and fetch these through the API. <Link className="link" to="/docs#progress-reports">Read how</Link></p>
        </div>
      )}
    </div>
  );
};

export default ProgressReports;

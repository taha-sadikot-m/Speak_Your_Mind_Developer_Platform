import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { errorText, sessionApi } from '../services/api';
import CoachReport from '../components/CoachReport';
import RoleFit from '../components/RoleFit';
import { Deliveries, type Delivery } from '../components/webhooks';
import { CopyLine, Icon, LoadError, Meter, Note, PageHead, Skeleton, Spinner, Status, dayTime, minutes, oneDecimal, plural, scoreTone, sentence, statusLabel, useAsk } from '../components/ui';

interface Answer {
  question_index: number; question_text: string; answer_text: string;
  score: number | null; feedback: string | null; asked_at: string; answered_at: string | null; ended_by?: string;
}
interface Conduct {
  level: 'CLEAR' | 'REVIEW' | 'HIGH'; times_left_page: number; seconds_away: number; paste_attempts: number; copy_attempts: number;
  fullscreen_exits: number; page_reloads: number; device_changes: number; spoken_percent: number | null; ended_by: string;
  events: { kind: string; question_index: number; seconds: number | null; at: string }[];
}
interface Session {
  room_id: string; set_name: string; candidate_name: string; candidate_email: string;
  candidate_metadata: Record<string, unknown> | null; status: string; room_url: string;
  expires_at: string; started_at: string | null; completed_at: string | null;
  role_fit: { applied_for: string | null; roles: { title: string }[] } | null; return_url: string | null; webhook_url: string | null; webhook_events: string[]; webhook_deliveries: Delivery[];
  progress: { current_question: number | null; answered: number; total_questions: number }; overall_score: number | null; verdict: string | null;
  analysis_status: string; analysis: Record<string, any> | null; answers: Answer[]; created_at: string; conduct?: Conduct | null;
  progress_report_latest?: { report_id: string; batch_id: string; status: string; generated_at: string | null } | null;
}
const working = (status?: string) => status === 'PENDING' || status === 'PROCESSING';

const Points: React.FC<{ title: string; items?: string[]; fix?: boolean }> = ({ title, items, fix }) => (!items?.length ? null : (
  <div><h3>{title}</h3><ul className={`ticks ${fix ? 'fix' : ''}`}>{items.map((text, i) => <li key={i}><Icon name={fix ? 'arrow-right' : 'check'} />{text}</li>)}</ul></div>
));

const Analysis: React.FC<{ analysis: Record<string, any> }> = ({ analysis: a }) => {
  const skills = Object.entries((a.competency_breakdown ?? {}) as Record<string, { score?: number; notes?: string }>);
  const scores = Object.entries((a.competency_scores ?? {}) as Record<string, number>);
  const ladder = a.skill_ladder && typeof a.skill_ladder === 'object' ? a.skill_ladder : null;
  return (
    <>
      {a.summary && <div className="sect"><p className="lead">{a.summary}</p></div>}
      {(a.strengths?.length > 0 || a.weaknesses?.length > 0) && <div className="sect skills"><Points title="Did well" items={a.strengths} /><Points title="Needs work" items={a.weaknesses} fix /></div>}
      {skills.length > 0 && (
        <div className="sect"><h3>Skills, out of 10</h3>
          <div className="skills">{skills.map(([key, skill]) => (
            <div key={key}><p>{sentence(key)}<b>{typeof skill?.score === 'number' ? oneDecimal(skill.score) : '–'}</b></p>
              <Meter value={(skill?.score ?? 0) * 10} tone={scoreTone((skill?.score ?? 0) * 10)} />{skill?.notes && <p className="fine">{skill.notes}</p>}</div>
          ))}</div>
        </div>
      )}
      {scores.length > 0 && (
        <div className="sect"><h3>Overall scores, out of 100</h3>
          <div className="skills">{scores.map(([key, score]) => <div key={key}><p>{sentence(key)}<b>{Math.round(score)}</b></p><Meter value={score} tone={scoreTone(score)} /></div>)}</div>
        </div>
      )}
      {ladder && (
        <div className="sect"><h3>SYM skill ladder</h3>
          <p style={{ marginBottom: 18 }}>Level <strong>{String(ladder.level)}</strong>, {Math.round(Number(ladder.score ?? 0))} out of 100{typeof ladder.progress_percent === 'number' && ladder.next_level && `, ${Math.round(ladder.progress_percent)}% of the way to ${ladder.next_level}`}.</p>
          {ladder.dimension_percentages && <div className="skills">{Object.entries(ladder.dimension_percentages as Record<string, number>).map(([key, value]) => <div key={key}><p>{sentence(key)}<b>{Math.round(Number(value))}%</b></p><Meter value={Number(value)} /></div>)}</div>}
        </div>
      )}
      {a.detailed_feedback && <div className="sect"><h3>Detailed feedback</h3><p className="prose">{a.detailed_feedback}</p></div>}
      {(a.standout_moment || a.communication_style_notes) && (
        <div className="sect skills">
          {a.standout_moment && <div><h3>Moment that stood out</h3><p>{a.standout_moment}</p></div>}
          {a.communication_style_notes && <div><h3>How they spoke</h3><p>{a.communication_style_notes}</p></div>}
        </div>
      )}
      {a.improvement_suggestions?.length > 0 && <div className="sect"><Points title="Suggestions for the candidate" items={a.improvement_suggestions} fix /></div>}
      {a.interview_completeness && <div className="sect"><h3>How much was answered: {String(a.interview_completeness).toLowerCase()}</h3>{a.completeness_note && <p className="prose">{a.completeness_note}</p>}</div>}
    </>
  );
};

const LEVEL = { CLEAR: ['good', 'Nothing unusual'], REVIEW: ['wait', 'Worth a look'], HIGH: ['bad', 'Needs your attention'] } as const;
const NOTICED: Record<string, string> = {
  left: 'Left the page', paste: 'Tried to paste', copy: 'Tried to copy', fullscreen_exit: 'Left full screen',
  resumed: 'Reloaded or reopened the page', new_device: 'Moved to another device',
};
const HANDED_IN: Record<string, string> = {
  time: 'Time ran out', passed: 'Chose not to answer after being asked for more', left: 'The interview ended during this question',
};
const howLong = (seconds: number) => (seconds < 60 ? plural(seconds, 'second') : minutes(seconds));

/** What the interview room noticed. It is evidence for the reader, and never changes the score. */
const ConductCard: React.FC<{ conduct: Conduct; over: boolean }> = ({ conduct: c, over }) => (
  <section className="card flush">
    <div className="card-h"><h2>Interview conduct</h2><span className={`st ${LEVEL[c.level][0]}`}>{LEVEL[c.level][1]}</span></div>
    <div className="sect">
      {c.ended_by === 'leaves' && <Note tone="bad" className="mb-4">The interview was ended because the candidate left the page too often.</Note>}
      {c.ended_by === 'abandoned' && <Note className="mb-4">The candidate stopped partway and never came back. We scored what they had said.</Note>}
      <dl className="facts">
        <div><dt>Left the page</dt><dd>{c.times_left_page ? `${plural(c.times_left_page, 'time')}, ${howLong(c.seconds_away)} in all` : 'Never'}</dd></div>
        <div><dt>Answered by voice</dt><dd>{c.spoken_percent === null ? '–' : `${c.spoken_percent}% of words, ${100 - c.spoken_percent}% typed`}</dd></div>
        <div><dt>Tried to paste or copy</dt><dd>{c.paste_attempts + c.copy_attempts ? `${plural(c.paste_attempts + c.copy_attempts, 'time')} (blocked)` : 'Never'}</dd></div>
        <div><dt>Changed device</dt><dd>{c.device_changes ? plural(c.device_changes, 'time') : 'Never'}</dd></div>
      </dl>
      {c.events.length > 0 && (
        <details className="noticed">
          <summary>{over ? 'See' : 'So far:'} {plural(c.events.length, 'event')}</summary>
          <ol>{c.events.map((e, i) => (
            <li key={i}><time dateTime={e.at}>{new Date(e.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
              <span>{NOTICED[e.kind] ?? sentence(e.kind)}{e.seconds !== null && ` for ${howLong(e.seconds)}`}, on question {e.question_index + 1}</span></li>
          ))}</ol>
        </details>
      )}
      <p className="fine" style={{ marginTop: 14 }}>This doesn’t change the score. A notification or a dropped connection can look like leaving, so talk to the candidate before you decide.</p>
    </div>
  </section>
);

const SessionDetail: React.FC = () => {
  const { roomId = '' } = useParams<{ roomId: string }>();
  const ask = useAsk();
  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState<'' | 'analysis' | 'report' | 'read'>('');
  const [analysisError, setAnalysisError] = useState('');
  const [reportError, setReportError] = useState('');
  const [report, setReport] = useState<Record<string, unknown> | null>(null);

  const refresh = useCallback(() => sessionApi.get(roomId).then((res) => setSession(res.data.data)), [roomId]);
  const load = useCallback(() => {
    setLoadError('');
    refresh().catch((err) => setLoadError(errorText(err, 'We couldn’t find this interview.')));
  }, [refresh]);
  useEffect(load, [load]);

  // Someone may be mid-interview, or the server may still be writing results: keep this page current.
  const analysing = session?.status === 'COMPLETED' && working(session.analysis_status);
  const reporting = working(session?.progress_report_latest?.status);
  const live = session?.status === 'IN_PROGRESS';
  const sending = !!session?.webhook_deliveries.some((d) => d.next_attempt_at && Date.parse(d.next_attempt_at) < Date.now() + 180_000);
  useEffect(() => {
    if (!analysing && !reporting && !live && !sending) return;
    const timer = window.setInterval(() => { refresh().catch(() => {}); }, live ? 15000 : 6000);
    return () => window.clearInterval(timer);
  }, [analysing, reporting, live, sending, refresh]);

  const back = <Link to="/sessions" className="back"><Icon name="arrow-left" /> Interviews</Link>;
  if (loadError) return <div className="page">{back}<LoadError message={loadError} onRetry={load} /></div>;
  if (!session) return <div className="page"><Skeleton heights={[90, 280, 400]} /></div>;

  const s = session;
  const analysis = s.analysis_status === 'DONE' && s.analysis && Object.keys(s.analysis).length > 0 ? s.analysis : null;
  const details = Object.entries(s.candidate_metadata ?? {});
  const perQuestion: Record<number, any> = Object.fromEntries((Array.isArray(s.analysis?.per_question) ? s.analysis!.per_question : []).map((p: any) => [p?.question_index, p]));
  const took = s.started_at && s.completed_at ? (Date.parse(s.completed_at) - Date.parse(s.started_at)) / 1000 : null;
  const latest = s.progress_report_latest;
  const conductCard = s.conduct && <ConductCard conduct={s.conduct} over={s.status === 'COMPLETED'} />;
  const open = (s.status === 'PENDING' || s.status === 'IN_PROGRESS') && Date.parse(s.expires_at) > Date.now();

  const analyse = async (again: boolean) => {
    if (again && !(await ask({ title: 'Analyse this interview again?', body: 'The new score and feedback will replace what’s here now. It can take up to two minutes.', action: 'Analyse again' }))) return;
    setAnalysisError(''); setBusy('analysis');
    try {
      setSession((await sessionApi.runAnalysis(roomId, { regenerate: again })).data.data);
    } catch (err) {
      setAnalysisError(errorText(err));
    } finally {
      setBusy('');
    }
  };
  const makeReport = async () => {
    const again = latest?.status === 'DONE';
    if (again && !(await ask({ title: 'Write a new report?', body: 'The new report becomes the latest one. The old one is kept under Progress reports.', action: 'Write new report' }))) return;
    setReportError(''); setBusy('report');
    try {
      await sessionApi.runProgressReport(roomId, { regenerate: again });
      setReport(null);
      await refresh();
    } catch (err) {
      setReportError(errorText(err));
    } finally {
      setBusy('');
    }
  };
  const readReport = async () => {
    if (report) { setReport(null); return; }
    setReportError(''); setBusy('read');
    try {
      setReport((await sessionApi.getProgressReport(roomId)).data.data?.report ?? {});
    } catch (err) {
      setReportError(errorText(err));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="page">
      {back}
      <PageHead label={s.set_name} title={s.candidate_name} action={<Status value={s.status} />}>{s.candidate_email}</PageHead>
      <div className="stack">
        <div className="verdict">
          <section className={`card laurel ${s.overall_score === null ? 'none' : ''}`} aria-label="Score">
            <div><b>{s.overall_score === null ? '–' : Math.round(s.overall_score)}</b><span>{s.overall_score === null ? 'no score yet' : 'out of 100'}</span></div>
            {s.verdict && <Status value={s.verdict} />}
          </section>
          <section className="card">
            <dl className="facts">
              <div><dt>Created</dt><dd>{dayTime(s.created_at)}</dd></div>
              <div><dt>{s.completed_at ? 'Completed' : open ? 'Link works until' : 'Link expired'}</dt><dd>{dayTime(s.completed_at ?? s.expires_at)}</dd></div>
              <div><dt>Time taken</dt><dd>{took !== null ? minutes(took) : '–'}</dd></div>
              <div><dt>Analysis</dt><dd>{s.status === 'COMPLETED' ? statusLabel(s.analysis_status, 'work') : 'Starts when the interview ends'}</dd></div>
              {s.role_fit && <div style={{ gridColumn: '1 / -1' }}><dt>Role fit</dt><dd>{s.role_fit.roles.length ? `Comparing ${s.role_fit.roles.map((r) => r.title).join(', ')}` : 'We’ll suggest roles'}{s.role_fit.applied_for && `. Applied for ${s.role_fit.applied_for}`}</dd></div>}
              {s.return_url && <div style={{ gridColumn: '1 / -1' }}><dt>Candidate goes back to</dt><dd>{s.return_url}</dd></div>}
              {details.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</dd></div>)}
            </dl>
            {open && <div className="fld" style={{ marginTop: 14 }}><span>Candidate’s link</span><CopyLine text={s.room_url} what="candidate’s link"><a className="quiet" href={s.room_url} target="_blank" rel="noopener noreferrer" aria-label="Open link in a new tab"><Icon name="arrow-up-right" /></a></CopyLine></div>}
          </section>
        </div>

        {live && <Note>{s.candidate_name} is being interviewed now{s.progress.current_question && `, on question ${s.progress.current_question} of ${s.progress.total_questions}`}. This page updates by itself.</Note>}
        {s.status === 'COMPLETED' && s.analysis_status === 'PROCESSING' && <Note><span className="row"><Spinner /> We’re analysing the answers. This usually takes 10–30 seconds.</span></Note>}
        {s.status === 'COMPLETED' && (s.analysis_status === 'PENDING' || s.analysis_status === 'FAILED') && (
          <section className="card card-h" style={{ marginBottom: 0 }}>
            <div style={{ flex: '1 1 340px' }}>
              <h2>{s.analysis_status === 'FAILED' ? 'The analysis didn’t work' : 'Waiting to be analysed'}</h2>
              <p style={{ marginTop: 6 }}>{s.analysis_status === 'FAILED' ? 'The answers are saved, so you can try again. It usually takes 10–30 seconds.' : 'This normally starts by itself when an interview ends. If nothing changes in a few minutes, start it here.'}</p>
            </div>
            <button type="button" className="btn" disabled={busy === 'analysis'} onClick={() => analyse(false)}>{busy === 'analysis' ? <><Spinner /> Analysing…</> : s.analysis_status === 'FAILED' ? 'Try again' : 'Analyse now'}</button>
          </section>
        )}
        {analysisError && <Note tone="bad">{analysisError}</Note>}

        {s.conduct?.level === 'HIGH' && conductCard}
        {analysis && (
          <section className="card flush">
            <div className="card-h"><h2>Results</h2><button type="button" className="quiet" disabled={busy === 'analysis'} onClick={() => analyse(true)}>{busy === 'analysis' ? <><Spinner /> Analysing…</> : <><Icon name="arrows-clockwise" /> Analyse again</>}</button></div>
            <Analysis analysis={analysis} />
          </section>
        )}

        {analysis?.role_fit && <RoleFit key={s.analysis_status + s.overall_score} fit={analysis.role_fit} />}

        {s.conduct && s.conduct.level !== 'HIGH' && conductCard}

        {s.answers.length > 0 && (
          <section className="card flush">
            <div className="card-h"><h2>What was said</h2><p>{plural(s.answers.length, 'question')}</p></div>
            <ol className="minutes">
              {[...s.answers].sort((x, y) => x.question_index - y.question_index).map((a) => {
                const extra = perQuestion[a.question_index];
                return (
                  <li key={a.question_index}>
                    <span className="no" aria-hidden="true">{a.question_index + 1}</span>
                    <div>
                      <p className="q">{a.question_text}</p>
                      {a.answer_text ? <p className="a">{a.answer_text}</p> : <p className="a none">No answer given</p>}
                      {a.ended_by && HANDED_IN[a.ended_by] && <p className="fine" style={{ marginTop: 6 }}>{HANDED_IN[a.ended_by]}</p>}
                      {a.feedback && <p className="side"><b>Feedback: </b>{a.feedback}</p>}
                      {extra?.better_answer && <p className="side"><b>A stronger answer: </b>{extra.better_answer}</p>}
                      {extra?.focus_area && <p className="fine" style={{ marginTop: 10 }}>Tests {sentence(String(extra.focus_area)).toLowerCase()}</p>}
                    </div>
                    {a.score !== null && <span className="sc">{oneDecimal(a.score)}<small> / 10</small></span>}
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {s.status === 'COMPLETED' && (
          <section className="card flush">
            <div className="card-h" style={report ? undefined : { border: 0 }}>
              <div style={{ flex: '1 1 340px' }}>
                <h2>Progress report</h2>
                <p style={{ marginTop: 6, maxWidth: '62ch' }}>
                  {latest?.status === 'DONE' ? `A coaching report for the candidate, written ${latest.generated_at ? dayTime(latest.generated_at) : 'earlier'}.`
                    : reporting ? 'The report is being written. This page updates by itself.'
                    : latest?.status === 'FAILED' ? 'The last report couldn’t be written. You can try again.'
                    : 'A coaching report the candidate can read: how they used their time, what to work on, and a practice plan.'}
                </p>
              </div>
              <div className="row">
                {latest?.status === 'DONE' && <button type="button" className="btn line small" disabled={busy === 'read'} aria-expanded={!!report} onClick={readReport}>{busy === 'read' && <Spinner />}{report ? 'Hide report' : 'Read report'}</button>}
                {reporting ? <span className="st busy"><Spinner /> Writing</span> : (
                  <button type="button" className={latest?.status === 'DONE' ? 'quiet' : 'btn small'} disabled={busy === 'report'} onClick={makeReport}>{busy === 'report' && <Spinner />}{latest?.status === 'DONE' ? 'Write a new one' : latest ? 'Try again' : 'Write report'}</button>
                )}
                <Link className="quiet" to="/progress-reports" state={{ prefilled: [s.room_id] }}>Compare interviews</Link>
              </div>
            </div>
            {reportError && <div style={{ padding: '0 24px 20px' }}><Note tone="bad">{reportError}</Note></div>}
            {report && <CoachReport report={report} />}
          </section>
        )}
        {s.webhook_url && <Deliveries url={s.webhook_url} events={s.webhook_events} deliveries={s.webhook_deliveries} onChange={refresh} />}
      </div>
    </div>
  );
};

export default SessionDetail;

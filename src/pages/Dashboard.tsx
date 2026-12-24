import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, errorText, sessionApi } from '../services/api';
import { getUser } from '../services/auth';
import Chamber, { type Seat } from '../components/Chamber';
import { Empty, Icon, LoadError, Meter, plural, Skeleton, Status, dayTime, useTitle } from '../components/ui';

interface Stats {
  total_sessions: number; completed_sessions: number; in_progress_sessions: number; sessions_this_month: number;
  average_score: number | null; total_question_sets: number; active_question_sets: number; api_keys_active: number;
  limits: { max_questions_per_set: number; sessions_per_day: number; sessions_per_month: number };
}

const Quota: React.FC<{ label: string; used: number; limit: number }> = ({ label, used, limit }) => {
  const share = limit > 0 ? (used / limit) * 100 : 0;
  return (
    <div>
      <dt>{label}<span>{used} of {limit}</span></dt>
      <dd>
        <Meter value={share} tone={share >= 90 ? 'bad' : share >= 70 ? 'warn' : ''} />
        {share >= 90 && <p className="fine" style={{ marginTop: 7 }}>{share >= 100 ? 'Limit reached. New interviews will be refused until it resets.' : 'Nearly at your limit.'}</p>}
      </dd>
    </div>
  );
};

const Dashboard: React.FC = () => {
  useTitle('Dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [sessions, setSessions] = useState<Seat[]>([]);
  const [error, setError] = useState('');
  const user = getUser();

  const load = useCallback(() => {
    setError('');
    Promise.all([dashboardApi.stats(), sessionApi.list()])
      .then(([s, list]) => { setStats(s.data.data); setSessions(list.data.data || []); })
      .catch((err) => setError(errorText(err)));
  }, []);
  useEffect(load, [load]);

  if (error) return <div className="page"><LoadError message={error} onRetry={load} /></div>;
  if (!stats) return <div className="page"><Skeleton heights={[330, 92, 380]} /></div>;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toISOString().slice(0, 10); // the server counts days in UTC
  const madeToday = sessions.filter((s) => new Date(s.created_at).toISOString().startsWith(today)).length;
  const recent = [...sessions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  const steps = [
    { done: stats.total_question_sets > 0, title: 'Write a question set', text: 'The questions every candidate will be asked.', to: '/sets', link: 'Create a set' },
    { done: stats.api_keys_active > 0, title: 'Create an API key', text: 'Your server uses it to ask for interviews.', to: '/api-keys', link: 'Create a key' },
    { done: stats.total_sessions > 0, title: 'Send an interview', text: 'One request returns a link to give your candidate.', to: '/sandbox', link: 'Try it in the Sandbox' },
  ];
  const first = steps.find((step) => !step.done);

  return (
    <div className="page stack">
      <section className="hall chamber">
        <div className="hall-t">
          {user?.organization_name && <p className="lab">{user.organization_name}</p>}
          <h1 style={{ marginTop: 10 }}>{greeting}, <em>{user?.full_name?.split(' ')[0] || 'developer'}</em></h1>
          <p>
            {stats.in_progress_sessions > 0
              ? `${plural(stats.in_progress_sessions, 'candidate')} ${stats.in_progress_sessions === 1 ? 'is' : 'are'} being interviewed right now.`
              : stats.total_sessions > 0 ? 'No one is being interviewed right now.' : 'Your first interview will take its seat here.'}
          </p>
          <div className="row">
            <Link className="btn" to={first ? first.to : '/sessions'}>{first ? first.link : 'See interviews'} <Icon name="arrow-right" /></Link>
            {first?.to !== '/sandbox' && <Link className="btn line" to="/sandbox">Open Sandbox</Link>}
          </div>
        </div>
        <Chamber sessions={sessions} total={stats.total_sessions} />
      </section>

      {first && (
        <section className="card">
          <h2 style={{ marginBottom: 18 }}>Get set up</h2>
          <ol className="steps">
            {steps.map((step) => (
              <li key={step.title} className={step.done ? 'done' : ''}>
                <b>{step.title}{step.done && <span className="sr-only"> (done)</span>}</b>
                <p>{step.text}</p>
                {!step.done && <Link className="link" to={step.to}>{step.link}</Link>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="sum">
        <div className="card"><p className="big">{stats.completed_sessions}</p><p>completed{stats.total_sessions > 0 && `, ${Math.round((stats.completed_sessions / stats.total_sessions) * 100)}% of all`}</p></div>
        <div className="card"><p className="big">{stats.average_score ?? '–'}</p><p>{stats.average_score === null ? 'no scores yet' : 'average score out of 100'}</p></div>
        <div className="card"><p className="big">{stats.active_question_sets}</p><p>{stats.active_question_sets === 1 ? 'question set' : 'question sets'} in use</p></div>
        <div className="card"><p className="big">{stats.api_keys_active}</p><p>active {stats.api_keys_active === 1 ? 'API key' : 'API keys'}</p></div>
      </div>

      <div className="board">
        <section className="card flush">
          <div className="card-h"><h2>Latest interviews</h2>{recent.length > 0 && <Link className="link" to="/sessions">See all</Link>}</div>
          {recent.length === 0 ? (
            <Empty title="No interviews yet">When you create one through the API, it appears here with its score.</Empty>
          ) : (
            <table className="tbl stackable">
              <thead><tr><th>Candidate</th><th>Status</th><th className="num">Score</th><th>Created</th></tr></thead>
              <tbody>
                {recent.map((s) => (
                  <tr key={s.room_id}>
                    <td><Link className="main" to={`/sessions/${s.room_id}`}>{s.candidate_name}</Link><small>{s.set_name}</small></td>
                    <td data-l="Status"><Status value={s.status} /></td>
                    <td data-l="Score" className="num"><strong>{s.overall_score ?? '–'}</strong></td>
                    <td data-l="Created">{dayTime(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card flush">
          <div className="card-h"><h2>Your limits</h2></div>
          <div className="fill"><dl className="quota">
            <Quota label="Interviews today" used={madeToday} limit={stats.limits.sessions_per_day} />
            <Quota label="Interviews this month" used={stats.sessions_this_month} limit={stats.limits.sessions_per_month} />
            <div><dt style={{ margin: 0 }}>Questions in each set<span>up to {stats.limits.max_questions_per_set}</span></dt></div>
          </dl>
          <p className="fine">Limits reset at midnight UTC. Practice interviews from Sandbox keys count too, but aren’t shown here.</p></div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;

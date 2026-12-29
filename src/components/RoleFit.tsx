import React, { useState } from 'react';
import { Note, plural } from './ui';

interface Need { need: string; rating: number | null; question_index: number | null; quote: string | null; note: string | null; ask_next: string | null }
type Level = 'STRONG' | 'GOOD' | 'PARTIAL' | 'WEAK';
interface Role { title: string; fit: number; level: Level; applied_for: boolean; reason: string | null; needs: Need[] }
export interface Fit {
  status: 'READY' | 'NOT_ENOUGH_SAID' | 'FAILED'; best_role: string | null; close_call: boolean; applied_for: string | null;
  evidence: 'STRONG' | 'FAIR' | 'THIN'; answers_used: number; roles: Role[];
}

const LEVEL: Record<Level, [string, string]> = {
  STRONG: ['good', 'Strong fit'], GOOD: ['good', 'Good fit'], PARTIAL: ['wait', 'Some signs'], WEAK: ['', 'Few signs'],
};
const EVIDENCE = { STRONG: 'plenty to go on', FAIR: 'enough for a first look', THIN: 'not much to go on' };
const POINTS = 10;
const filled = (need: Need) => Math.round(need.rating ?? 0);
const ordinal = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][n] ?? `number ${n + 1}`;

/** Seats per row in one block, front bench first. They add up to 10, so a seat is one point out of ten. */
const ROWS = [2, 2, 3, 3];
const GAP = 0.1;
const at = (radius: number, angle: number) => ({ x: 280 - radius * Math.cos(angle), y: 272 - radius * Math.sin(angle) });

/** One block of seats per need, filled by how well the candidate showed it. Hollow means it never came up. */
const Benches: React.FC<{ role: Role; active: number | null; onActive: (need: number | null) => void }> = ({ role, active, onActive }) => {
  const width = (Math.PI - GAP * (role.needs.length - 1)) / role.needs.length;
  const total = role.needs.reduce((sum, need) => sum + filled(need), 0);
  return (
    <div className="benches">
      <svg viewBox="0 0 560 290" role="img" aria-label={`${role.title}: ${total} of ${role.needs.length * POINTS} seats filled. The list below explains each one.`}>
        {role.needs.map((need, block) => {
          const start = block * (width + GAP);
          const label = at(264, start + width / 2);
          let seat = 0;
          return (
            <g key={`${role.title}-${block}`} className={active !== null && active !== block ? 'dim' : ''} onMouseEnter={() => onActive(block)} onMouseLeave={() => onActive(null)}>
              {ROWS.flatMap((count, row) => Array.from({ length: count }, (_, i) => {
                const { x, y } = at(140 + row * 31, start + (width * (i + 0.5)) / count);
                const kind = need.rating === null ? 'none' : seat++ < filled(need) ? 'full' : 'part';
                return <circle key={`${row}-${i}`} className={kind} cx={x} cy={y} r={kind === 'none' ? 10 : 11} style={{ animationDelay: `${block * 70 + row * 45}ms` }} />;
              }))}
              <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central">{block + 1}</text>
            </g>
          );
        })}
      </svg>
      <p className="benches-n"><b>{LEVEL[role.level][1]}</b><span>{total} of {role.needs.length * POINTS} seats</span></p>
    </div>
  );
};

const headline = (fit: Fit): React.ReactNode => {
  const [first, second] = fit.roles;
  if (!fit.best_role) return 'No role stood out';
  if (fit.close_call) return <>Between <em>{first.title}</em> and <em>{second.title}</em></>;
  return <>Best suited to <em>{first.title}</em></>;
};
const aside = (fit: Fit): string => {
  const place = fit.roles.findIndex((role) => role.applied_for);
  if (!fit.best_role) return 'Their answers didn’t show enough of what these roles need. The questions below would help you find out.';
  if (fit.close_call) return `These are too near to separate from one interview${place > 1 ? `. They applied for ${fit.roles[place].title}, which came ${ordinal(place)}` : ''}.`;
  if (place === 0) return 'This is the role they applied for.';
  return place > 0 ? `They applied for ${fit.roles[place].title}, which came ${ordinal(place)}.` : '';
};

/** Which role the candidate seems to suit, and the words that show it. */
const RoleFit: React.FC<{ fit: Fit }> = ({ fit }) => {
  const [picked, setPicked] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  if (fit.status !== 'READY' || fit.roles.length === 0) {
    return (
      <section className="card flush">
        <div className="card-h"><h2>Role fit</h2></div>
        <div className="sect"><Note>{fit.status === 'NOT_ENOUGH_SAID'
          ? 'The candidate said too little for us to suggest a role.'
          : 'We couldn’t compare roles this time. The rest of the results are complete. Choose “Analyse again” above to have another go.'}</Note></div>
      </section>
    );
  }
  const role = fit.roles[picked] ?? fit.roles[0];
  const more = aside(fit);
  const unseen = role.needs.filter((need) => need.rating === null).length;
  return (
    <section className="card flush">
      <div className="card-h"><h2>Role fit</h2><p>{plural(fit.answers_used, 'answer')}, {EVIDENCE[fit.evidence]}</p></div>
      <div className="fit">
        <div className="chamber fit-c">
          <Benches role={role} active={active} onActive={setActive} />
          <ul className="fit-k"><li><i className="full" />Shown</li><li><i className="part" />Room to grow</li><li><i className="none" />Didn’t come up</li></ul>
        </div>
        <div>
          <h3 className="fit-t">{headline(fit)}</h3>
          {more && <p>{more}</p>}
          <div className="fit-r" role="group" aria-label="Roles compared, best first">
            {fit.roles.map((r, i) => (
              <button key={r.title} type="button" aria-pressed={i === picked} onClick={() => { setPicked(i); setActive(null); }}>
                <b>{r.title}{r.applied_for && <small>Applied for this</small>}</b>
                <span className={`st ${LEVEL[r.level][0]}`}>{LEVEL[r.level][1]}</span>
                <span className="meter" aria-hidden="true"><i style={{ width: `${r.fit}%` }} /></span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="sect">
        <h3>What the role of {role.title} needs</h3>
        {role.reason && <p className="prose">{role.reason}</p>}
        <ol className="needs">
          {role.needs.map((need, i) => (
            <li key={i} className={active === i ? 'on' : ''} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
              <span className="no" aria-hidden="true">{i + 1}</span>
              <div>
                <p className="q">{need.need}</p>
                {need.quote && <blockquote>“{need.quote}”</blockquote>}
                {need.rating !== null
                  ? <p className="fine">{need.note} {need.question_index !== null && `From question ${need.question_index + 1}.`}</p>
                  : <p className="fine">Nothing they said showed this.</p>}
                {need.ask_next && <p className="ask"><b>Ask next: </b>{need.ask_next}</p>}
              </div>
              {need.rating !== null ? <span className="sc">{filled(need)}<small> / {POINTS}</small></span> : <span className="st">Didn’t come up</span>}
            </li>
          ))}
        </ol>
        <p className="fine" style={{ marginTop: 16 }}>
          {unseen > 0 && 'A need that didn’t come up counts as unproven, not as a weakness. '}
          This is a suggestion from one interview, and it doesn’t change the score. Talk to the candidate before you decide.
        </p>
      </div>
    </section>
  );
};

export default RoleFit;

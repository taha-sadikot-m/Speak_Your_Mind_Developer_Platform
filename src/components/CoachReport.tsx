import React from 'react';
import { Icon, sentence } from './ui';

type Json = Record<string, any>;
const words = (key: string) => sentence(key.replace(/([a-z])([A-Z])/g, '$1 $2'));
const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()) : []);

const Points: React.FC<{ title: string; items: unknown; fix?: boolean }> = ({ title, items, fix }) => {
  const rows = list(items);
  return rows.length === 0 ? null : (
    <div>
      <h3>{title}</h3>
      <ul className={`ticks ${fix ? 'fix' : ''}`}>{rows.map((text, i) => <li key={i}><Icon name={fix ? 'arrow-right' : 'check'} />{text}</li>)}</ul>
    </div>
  );
};

/** The coaching report the server writes for one candidate. Any part may be missing. */
const CoachReport: React.FC<{ report: Json }> = ({ report }) => {
  const summary = report.coachExecutiveSummary ?? report.executive_summary ?? report.executiveSummary;
  const progress: Json = report.overallProgressAssessment ?? {};
  const skills = Object.entries((report.skillProfile ?? {}) as Record<string, Json>).filter(([, skill]) => skill && typeof skill === 'object');
  const pace: Json = report.pacingAndTimeUse ?? {};
  const moments: Json = report.sessionSpecificHighlights ?? {};
  const plan: Json = report.coachPlan ?? {};
  const weeks = (Array.isArray(plan.weeklyPracticePlan) ? plan.weeklyPracticePlan : []) as Json[];
  const next: Json = plan.nextInterviewStrategy ?? {};
  const headline = report.headline ?? report.title;
  const note = report.encouragementNote ?? report.detailed_narrative;

  return (
    <div>
      <div className="sect">
        {progress.trajectory && <p className="lab">Progress: {String(progress.trajectory)}</p>}
        {headline && <h2 style={{ margin: '6px 0 10px' }}>{String(headline)}</h2>}
        {summary && <p className="prose">{String(summary)}</p>}
      </div>
      {(list(progress.whatChangedMost).length > 0 || list(progress.whatStayedConsistent).length > 0) && (
        <div className="sect skills"><Points title="What changed most" items={progress.whatChangedMost} /><Points title="What stayed the same" items={progress.whatStayedConsistent} /></div>
      )}
      {skills.length > 0 && (
        <div className="sect">
          <h3>Skills</h3>
          <div className="skills">
            {skills.map(([key, skill]) => (
              <div key={key}>
                <p>{words(key)}{skill.level && <span className="st busy">{String(skill.level)}</span>}</p>
                {list(skill.observations).map((text, i) => <p key={i} className="fine">{text}</p>)}
                {list(skill.microDrills).length > 0 && <p className="fine"><strong>Try: </strong>{list(skill.microDrills).join(' ')}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {(pace.coachRead || list(pace.wins).length > 0) && (
        <div className="sect stack">
          {pace.coachRead && <div><h3>Pace and timing</h3><p className="prose">{String(pace.coachRead)}</p></div>}
          <div className="skills"><Points title="Used time well" items={pace.wins} /><Points title="Lost time" items={pace.frictionPoints} fix /></div>
        </div>
      )}
      {(moments.bestMoment || moments.momentToRedo) && (
        <div className="sect skills">
          {moments.bestMoment && <div><h3>Best moment</h3><p>{String(moments.bestMoment)}</p></div>}
          {moments.momentToRedo && <div><h3>One to try again</h3><p>{String(moments.momentToRedo)}</p></div>}
        </div>
      )}
      {(list(plan.priorityFocusForNext7Days).length > 0 || weeks.length > 0 || list(report.recommended_practice).length > 0) && (
        <div className="sect stack">
          <Points title="Focus for the next 7 days" items={plan.priorityFocusForNext7Days ?? report.recommended_practice} fix />
          {weeks.length > 0 && (
            <div className="skills">
              {weeks.map((week, i) => <div key={i}><h3>{String(week.dayRange ?? '')}</h3>{week.focus && <p>{String(week.focus)}</p>}{list(week.exercises).map((text, n) => <p key={n} className="fine">{text}</p>)}</div>)}
            </div>
          )}
        </div>
      )}
      {['before', 'during', 'after'].some((part) => list(next[part]).length > 0) && (
        <div className="sect skills"><Points title="Before the next interview" items={next.before} fix /><Points title="During it" items={next.during} fix /><Points title="Afterwards" items={next.after} fix /></div>
      )}
      {note && <div className="sect"><p className="lead">{String(note)}</p></div>}
    </div>
  );
};

export default CoachReport;

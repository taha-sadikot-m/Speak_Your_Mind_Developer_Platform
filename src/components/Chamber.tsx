import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { statusLabel } from './ui';

export interface Seat { room_id: string; candidate_name: string; set_name: string; status: string; overall_score: number | null; created_at: string }

/** Order around the chamber, left to right. Shape changes with colour, so neither is needed alone. */
const PARTIES = [
  { status: 'COMPLETED', fill: '#fed501', ring: '#fed501' },
  { status: 'IN_PROGRESS', fill: '#7cc4ff', ring: '#fff' },
  { status: 'PENDING', fill: 'transparent', ring: '#dfe7f6' },
  { status: 'ABORTED', fill: '#e58a86', ring: '#e58a86', cross: true },
  { status: 'EXPIRED', fill: '#7d90b8', ring: '#7d90b8', small: true },
] as const;

const ROWS = [14, 18, 22, 26, 30];
export const SEATS = ROWS.reduce((a, b) => a + b, 0);

/** Every place in the half circle, sorted by angle so each status forms a wedge, as in a real chamber. */
const PLACES = ROWS.flatMap((count, row) => {
  const radius = 126 + row * 32;
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI - (Math.PI * i) / (count - 1);
    return { x: 280 + radius * Math.cos(angle), y: 274 - radius * Math.sin(angle), angle };
  });
}).sort((a, b) => b.angle - a.angle || a.y - b.y);

/** Each interview takes a seat. Shows the newest ones that fit; the count is always the full total. */
const Chamber: React.FC<{ sessions: Seat[]; total: number }> = ({ sessions, total }) => {
  const navigate = useNavigate();
  const [over, setOver] = useState<{ seat: Seat; x: number; y: number } | null>(null);
  const seated = useMemo(() => {
    const newest = [...sessions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, SEATS);
    return PARTIES.flatMap((party) => newest.filter((s) => s.status === party.status).map((session) => ({ session, party })));
  }, [sessions]);
  const counts = PARTIES.map((party) => ({ party, n: sessions.filter((s) => s.status === party.status).length })).filter(({ n }) => n > 0);

  return (
    <div className="rise">
      <div className="seats" onMouseLeave={() => setOver(null)}>
        <svg viewBox="0 0 560 290" role="img" aria-label={`${total} interviews: ${counts.map(({ party, n }) => `${n} ${statusLabel(party.status).toLowerCase()}`).join(', ') || 'none yet'}`}>
          {PLACES.map((place, i) => {
            const taken = seated[i];
            if (!taken) return <circle key={i} cx={place.x} cy={place.y} r={8} fill="rgba(255,255,255,.08)" />;
            const { party, session } = taken;
            return (
              <g key={session.room_id}>
                <circle
                  data-id={session.room_id} cx={place.x} cy={place.y} r={'small' in party ? 6 : 10}
                  fill={party.fill === 'transparent' ? 'rgba(255,255,255,.02)' : party.fill} stroke={party.ring} strokeWidth={party.fill === 'transparent' || party.status === 'IN_PROGRESS' ? 2 : 0}
                  onMouseEnter={() => setOver({ seat: session, x: place.x, y: place.y })}
                  onClick={() => navigate(`/sessions/${session.room_id}`)}
                />
                {'cross' in party && <path d={`M${place.x - 3.5} ${place.y - 3.5}l7 7m0-7l-7 7`} stroke="#001542" strokeWidth={2} pointerEvents="none" />}
              </g>
            );
          })}
        </svg>
        <p className="seats-n"><b>{total}</b><span>{total === 1 ? 'interview' : 'interviews'}</span></p>
        {over && (
          <div className="seat-tip" style={{ left: `clamp(100px, ${(over.x / 560) * 100}%, calc(100% - 100px))`, top: `${(over.y / 290) * 100}%` }}>
            <b>{over.seat.candidate_name}</b>
            {over.seat.set_name}<br />
            {statusLabel(over.seat.status)}{over.seat.overall_score !== null && `, ${over.seat.overall_score} out of 100`}
          </div>
        )}
      </div>
      {counts.length > 0 && (
        <div className="seats-k">
          {counts.map(({ party, n }) => (
            <Link key={party.status} to={`/sessions?status=${party.status}`}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r={'small' in party ? 4.5 : 7} fill={party.fill} stroke={party.ring} strokeWidth={party.fill === 'transparent' || party.status === 'IN_PROGRESS' ? 1.6 : 0} />
                {'cross' in party && <path d="M5.5 5.5l5 5m0-5l-5 5" stroke="#001542" strokeWidth="1.6" />}
              </svg>
              {statusLabel(party.status)} <b>{n}</b>
            </Link>
          ))}
        </div>
      )}
      {total > SEATS && <p className="fine" style={{ textAlign: 'center', color: 'rgba(255,255,255,.75)' }}>Seats show your newest {SEATS}.</p>}
    </div>
  );
};

export default Chamber;

import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CodeBlock, JSONBlock, LanguageProvider } from '../components/Code';
import { CopyLine, Note, PageHead } from '../components/ui';

const Param: React.FC<{ name: string; type: string; required?: boolean; desc: string }> = ({ name, type, required, desc }) => (
  <tr>
    <td><code>{(name.match(/[^._]+[._]?/g) ?? [name]).map((part, i) => <React.Fragment key={i}>{i > 0 && <wbr />}{part}</React.Fragment>)}</code>{required && <small>Required</small>}</td>
    <td data-l="Type">{type}</td>
    <td data-l="What it does">{desc}</td>
  </tr>
);

const EndpointRow: React.FC<{ method: string; path: string; desc: string }> = ({ method, path, desc }) => (
  <div><span className={`meth ${method}`}>{method}</span><code>{path}</code><p>{desc}</p></div>
);

const Section: React.FC<{ id: string; title: string; children: React.ReactNode }> = ({ id, title, children }) => (
  <section id={id}><h2>{title}</h2>{children}</section>
);

const SECTIONS = [
  { id: 'overview', label: 'How it works' },
  { id: 'auth', label: 'Authentication' },
  { id: 'create', label: 'Create an interview' },
  { id: 'create-bulk', label: 'Create in bulk' },
  { id: 'status', label: 'Track an interview' },
  { id: 'list', label: 'List interviews' },
  { id: 'analysis', label: 'Get results' },
  { id: 'role-fit', label: 'Role fit' },
  { id: 'in-app', label: 'Show it in your app' },
  { id: 'address', label: 'Status in the address' },
  { id: 'conduct', label: 'Interview conduct' },
  { id: 'run-analysis', label: 'Analyse again' },
  { id: 'progress-reports', label: 'Progress reports' },
  { id: 'transcript', label: 'Get the transcript' },
  { id: 'webhooks', label: 'Webhooks' },
  { id: 'portal', label: 'Portal API' },
  { id: 'errors', label: 'Errors and limits' },
];

const Docs: React.FC = () => {
  const { hash } = useLocation();
  const [active, setActive] = useState('overview');

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  useEffect(() => {
    const onScroll = () => {
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = SECTIONS.filter((s) => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) < 160);
      setActive(atEnd ? SECTIONS[SECTIONS.length - 1].id : passed.length ? passed[passed.length - 1].id : 'overview');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <LanguageProvider>
    <div className="page">
      <PageHead label="Version 1.0" title="API reference">Put spoken interviews inside your own product. Create an interview, send your candidate the link, and collect their score, feedback and transcript.</PageHead>
      <div className="ref">
        <nav className="ref-nav" aria-label="On this page">
          {SECTIONS.map(({ id, label }) => <Link key={id} to={`#${id}`} aria-current={active === id ? 'true' : undefined} onClick={() => document.getElementById(id)?.scrollIntoView()}>{label}</Link>)}
        </nav>
        <div>
          <div className="fld ref-top"><span>Every address starts with</span><CopyLine text="https://api.symedu.in" what="base address" /></div>
        {/* === Overview === */}
        <Section id="overview" title="How it works">
          <ol className="steps card">
            <li><b>Write a question set</b><p>Do this in the portal or through the API. Each set has a <code className="ic-code">set_id</code>.</p></li>
            <li><b>Create an interview</b><p>Send the <code className="ic-code">set_id</code> and your candidate’s details. You get back a <code className="ic-code">room_url</code> to give them.</p></li>
            <li><b>Get the results</b><p>Ask for the analysis, or give us a webhook address and we’ll send it to you.</p></li>
          </ol>
          <Note>
            <strong>Testing first?</strong> Sandbox keys return practice interviews. Their links open a test page, not an interview. Use a Live key for real candidates.
          </Note>
        </Section>

        {/* === Auth === */}
        <Section id="auth" title="Authentication">
          <p>
            All Public API requests must include your API key in the <code className="ic-code">X-API-Key</code> header.
            Generate keys from the <Link className="link" to="/api-keys">API keys</Link> page.
          </p>
          <CodeBlock code={{
            curl: `curl -X POST https://api.symedu.in/api/v1/developer/sessions/ \\
  -H "X-API-Key: sym_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{"set_id": "...", "candidate_name": "Alice"}'`,
            python: `import requests

response = requests.post(
    "https://api.symedu.in/api/v1/developer/sessions/",
    headers={
        "X-API-Key": "sym_live_your_key_here",
        "Content-Type": "application/json"
    },
    json={"set_id": "uuid", "candidate_name": "Alice"}
)`,
            javascript: `const response = await fetch(
  "https://api.symedu.in/api/v1/developer/sessions/",
  {
    method: "POST",
    headers: {
      "X-API-Key": "sym_live_your_key_here",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ set_id: "uuid", candidate_name: "Alice" })
  }
);`,
            php: `<?php
$res = $client->post(
    "https://api.symedu.in/api/v1/developer/sessions/",
    [
        "headers" => ["X-API-Key" => "sym_live_your_key_here"],
        "json"    => ["set_id" => "uuid", "candidate_name" => "Alice"]
    ]
);`,
          }} />
          <div className="card flush">
            <table className="tbl stackable">
              <thead><tr><th>Starts with</th><th>Type</th><th>What it does</th></tr></thead>
              <tbody>
                <tr><td><code className="ic-code">sym_sandbox_</code></td><td data-l="Type">Sandbox</td><td data-l="What it does">Practice responses, no real interviews</td></tr>
                <tr><td><code className="ic-code">sym_live_</code></td><td data-l="Type">Live</td><td data-l="What it does">Real interviews and analysis, counted towards your limits</td></tr>
              </tbody>
            </table>
          </div>
        </Section>

        {/* === Create === */}
        <Section id="create" title="Create an interview">
          <div className="card flush ends">
            <EndpointRow method="POST" path="/api/v1/developer/sessions/" desc="Create a new interview room for a candidate" />
          </div>
          <h3>Request body</h3>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Field</th><th>Type</th><th>What it does</th></tr></thead>
              <tbody>
                <Param name="set_id"             type="uuid"    required desc="UUID of the question set to use" />
                <Param name="candidate_name"      type="string"  required desc="Full name — shown in the interview room" />
                <Param name="candidate_email"     type="string"  required desc="Candidate email address" />
                <Param name="candidate_metadata"  type="object"         desc="Optional key-value metadata (e.g. job_id, role)" />
                <Param name="role_fit"            type="boolean"        desc="Adds which role the candidate seems to suit to the results (default false). See Role fit" />
                <Param name="webhook_url"         type="string"         desc="Where to send events about this interview. Left out, the address saved on your API key is used" />
                <Param name="webhook_events"      type="string[]"       desc="Which events to send, such as interview.ended. Left out, the choice saved on your API key is used. See Webhooks" />
                <Param name="return_url"          type="string"         desc="Where the candidate goes when the interview ends, with its status added. Left out, the address saved on your API key is used. See Status in the address" />
                <Param name="expiry_hours"        type="integer"        desc="Hours until room_url expires (default 72, max 168)" />
              </tbody>
            </table>
          </div>
          <CodeBlock code={{
            curl: `curl -X POST https://api.symedu.in/api/v1/developer/sessions/ \\
  -H "X-API-Key: sym_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "set_id": "3f4a1b2c-...",
    "candidate_name": "Alice Smith",
    "candidate_email": "alice@company.com",
    "candidate_metadata": {"job_id": "SWE-042"},
    "webhook_url": "https://your-app.com/hooks/sym",
    "expiry_hours": 48
  }'`,
            python: `import requests

response = requests.post(
    "https://api.symedu.in/api/v1/developer/sessions/",
    headers={"X-API-Key": "sym_live_your_key_here"},
    json={
        "set_id": "3f4a1b2c-...",
        "candidate_name": "Alice Smith",
        "candidate_email": "alice@company.com",
        "candidate_metadata": {"job_id": "SWE-042"},
        "webhook_url": "https://your-app.com/hooks/sym",
        "expiry_hours": 48
    }
)
data = response.json()
room_url = data["data"]["room_url"]
print(f"Send this to Alice: {room_url}")`,
            javascript: `const res = await fetch(
  "https://api.symedu.in/api/v1/developer/sessions/",
  {
    method: "POST",
    headers: {
      "X-API-Key": "sym_live_your_key_here",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      set_id: "3f4a1b2c-...",
      candidate_name: "Alice Smith",
      candidate_email: "alice@company.com",
      candidate_metadata: { job_id: "SWE-042" },
      webhook_url: "https://your-app.com/hooks/sym"
    })
  }
);
const { data } = await res.json();
console.log("Room URL:", data.room_url);`,
            php: `$res = $client->post("https://api.symedu.in/api/v1/developer/sessions/", [
    "headers" => ["X-API-Key" => "sym_live_your_key_here"],
    "json"    => [
        "set_id"             => "3f4a1b2c-...",
        "candidate_name"     => "Alice Smith",
        "candidate_email"    => "alice@company.com",
        "candidate_metadata" => ["job_id" => "SWE-042"],
        "webhook_url"        => "https://your-app.com/hooks/sym"
    ]
]);
$data = json_decode($res->getBody(), true)["data"];
echo $data["room_url"];`,
          }} />
          <JSONBlock label="201 Created" obj={{
            status: "success",
            data: {
              room_id: "e4a1f923-c2b4-4d91-a7f3-8b0e2d1c9a56",
              room_url: "https://www.symedu.in/interview-room/e4a1f923-...",
              candidate_name: "Alice Smith",
              set_name: "Frontend Engineer Interview",
              question_count: 5,
              expires_at: "2026-04-28T18:30:00Z",
              status: "PENDING"
            }
          }} />
        </Section>

        {/* === Bulk create === */}
        <Section id="create-bulk" title="Create interviews in bulk">
          <p>
            Use this when sending interviews to a group. One request creates up to 100 rooms and counts once towards
            your per-minute limit. Each candidate counts towards your daily and monthly session limits.
            Rooms come back in the same order as <code className="ic-code">candidates</code>. If any candidate is
            invalid, nothing is created and the error shows which one to fix.
          </p>
          <div className="card flush ends">
            <EndpointRow method="POST" path="/api/v1/developer/sessions/bulk/" desc="Create interview rooms for up to 100 candidates" />
          </div>
          <CodeBlock code={{
            curl: `curl -X POST https://api.symedu.in/api/v1/developer/sessions/bulk/ \\
  -H "X-API-Key: sym_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "set_id": "3f4a1b2c-...",
    "webhook_url": "https://your-app.com/hooks/sym",
    "expiry_hours": 72,
    "candidates": [
      {"candidate_name": "Alice Smith", "candidate_email": "alice@company.com", "candidate_metadata": {"student_id": "101"}},
      {"candidate_name": "Ravi Kumar", "candidate_email": "ravi@company.com", "candidate_metadata": {"student_id": "102"}}
    ]
  }'`,
            python: `response = requests.post(
    "https://api.symedu.in/api/v1/developer/sessions/bulk/",
    headers={"X-API-Key": "sym_live_your_key_here"},
    json={
        "set_id": "3f4a1b2c-...",
        "webhook_url": "https://your-app.com/hooks/sym",
        "candidates": [
            {
                "candidate_name": s.name,
                "candidate_email": s.email,
                "candidate_metadata": {"student_id": s.id},
            }
            for s in students
        ],
    },
    timeout=60,
)
response.raise_for_status()
for room in response.json()["data"]:
    print(room["candidate_metadata"]["student_id"], room["room_url"])`,
            javascript: `const res = await fetch("https://api.symedu.in/api/v1/developer/sessions/bulk/", {
  method: "POST",
  headers: { "X-API-Key": "sym_live_your_key_here", "Content-Type": "application/json" },
  body: JSON.stringify({
    set_id: "3f4a1b2c-...",
    webhook_url: "https://your-app.com/hooks/sym",
    candidates: students.map(s => ({
      candidate_name: s.name,
      candidate_email: s.email,
      candidate_metadata: { student_id: s.id }
    }))
  })
});
if (!res.ok) throw new Error(JSON.stringify(await res.json()));
const { data: rooms } = await res.json();`,
            php: `$res = $client->post("https://api.symedu.in/api/v1/developer/sessions/bulk/", [
    "headers" => ["X-API-Key" => "sym_live_your_key_here"],
    "json"    => [
        "set_id"      => "3f4a1b2c-...",
        "webhook_url" => "https://your-app.com/hooks/sym",
        "candidates"  => array_map(fn($s) => [
            "candidate_name"     => $s->name,
            "candidate_email"    => $s->email,
            "candidate_metadata" => ["student_id" => $s->id],
        ], $students)
    ]
]);
$rooms = json_decode($res->getBody(), true)["data"];`,
          }} />
          <JSONBlock label="201 Created" obj={{
            status: "success",
            count: 2,
            data: [{
              room_id: "e4a1f923-...",
              room_url: "https://www.symedu.in/interview-room/e4a1f923-...",
              candidate_name: "Alice Smith",
              candidate_email: "alice@company.com",
              candidate_metadata: { student_id: "101" },
              question_count: 5,
              expires_at: "2026-04-28T18:30:00Z",
              status: "PENDING"
            }]
          }} />
        </Section>

        {/* === Status === */}
        <Section id="status" title="Track an interview">
          <p>
            Ask where one interview stands at any time: whether it has started, which question the candidate is on, and how it ended.
            To be told instead of asking, use <Link className="link" to="#webhooks">webhooks</Link>.
          </p>
          <div className="card flush ends">
            <EndpointRow method="GET" path="/api/v1/developer/sessions/{room_id}/" desc="Status and progress of one interview" />
          </div>
          <CodeBlock code={{
            curl:       `curl https://api.symedu.in/api/v1/developer/sessions/{room_id}/ \\\n  -H "X-API-Key: sym_live_your_key_here"`,
            python:     `r = requests.get(\n    f"https://api.symedu.in/api/v1/developer/sessions/{room_id}/",\n    headers={"X-API-Key": "sym_live_your_key_here"},\n    timeout=30,\n)\nr.raise_for_status()\ninterview = r.json()["data"]\nprint(interview["status"], interview["progress"]["answered"], "answered")`,
            javascript: `const res = await fetch(\n  \`https://api.symedu.in/api/v1/developer/sessions/\${roomId}/\`,\n  { headers: { "X-API-Key": "sym_live_your_key_here" } }\n);\nif (!res.ok) throw new Error(await res.text());\nconst { data } = await res.json();\nconsole.log(data.status, data.progress.answered, "answered");`,
            php:        `$res = $client->get("https://api.symedu.in/api/v1/developer/sessions/{$roomId}/", [\n    "headers" => ["X-API-Key" => "sym_live_your_key_here"]\n]);\n$interview = json_decode($res->getBody(), true)["data"];\necho $interview["status"];`,
          }} />
          <JSONBlock label="200 OK, during an interview" obj={{
            status: "success",
            data: {
              room_id: "e4a1f923-c2b4-4d91-a7f3-8b0e2d1c9a56",
              status: "IN_PROGRESS",
              ended_by: null,
              progress: { current_question: 3, answered: 2, total_questions: 5 },
              set_id: "3f4a1b2c-...",
              set_name: "Frontend Engineer Interview",
              candidate_name: "Alice Smith",
              candidate_email: "alice@company.com",
              candidate_metadata: { job_id: "SWE-042" },
              room_url: "https://www.symedu.in/interview-room/e4a1f923-...",
              role_fit: false,
              analysis_status: "PENDING",
              overall_score: null,
              verdict: null,
              created_at: "2026-04-25T09:00:00+00:00",
              expires_at: "2026-04-28T09:00:00+00:00",
              started_at: "2026-04-25T10:12:04+00:00",
              completed_at: null,
              duration_seconds: null,
              updated_at: "2026-04-25T10:17:31+00:00",
              conduct: { level: "CLEAR", times_left_page: 0 }
            }
          }} />
          <h3>What the fields mean</h3>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Field</th><th>Values</th><th>What it means</th></tr></thead>
              <tbody>
                <Param name="status" type="string" desc="PENDING: not started. IN_PROGRESS: happening now. COMPLETED: over. EXPIRED: the link ran out before the candidate started" />
                <Param name="ended_by" type="string or null" desc="candidate: they reached the end. leaves: they left the page too often. abandoned: they stopped partway and never came back" />
                <Param name="progress" type="object" desc="current_question counts from 1 and is null when nobody is being interviewed. answered leaves out questions that were skipped or left empty" />
                <Param name="analysis_status" type="string" desc="PENDING: waiting. PROCESSING: being scored. DONE: results are ready. FAILED: run the analysis again" />
                <Param name="duration_seconds" type="integer or null" desc="Time from start to end" />
                <Param name="updated_at" type="datetime" desc="When the interview last changed" />
              </tbody>
            </table>
          </div>
          <p>An interview counts as abandoned 75 minutes after the candidate’s last question. What they had already said is still scored.</p>
        </Section>

        {/* === List === */}
        <Section id="list" title="List interviews">
          <p>
            See where all your interviews stand, newest first. Each entry has the same fields as above, without <code className="ic-code">conduct</code>.
            To keep your own records current, remember the newest <code className="ic-code">updated_at</code> you’ve seen and ask only for what changed after it.
          </p>
          <div className="card flush ends">
            <EndpointRow method="GET" path="/api/v1/developer/sessions/" desc="Status and progress of all your interviews" />
          </div>
          <h3>Filters</h3>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Field</th><th>Type</th><th>What it does</th></tr></thead>
              <tbody>
                <Param name="status" type="string" desc="Only PENDING, IN_PROGRESS, COMPLETED or EXPIRED" />
                <Param name="set_id" type="uuid" desc="Only interviews that use this question set" />
                <Param name="candidate_email" type="string" desc="Only this candidate" />
                <Param name="updated_after" type="datetime" desc="Only interviews that changed after this time, such as 2026-04-25T10:00:00Z" />
                <Param name="limit" type="integer" desc="How many to return (default 50, max 200)" />
                <Param name="offset" type="integer" desc="How many to skip, for the next page" />
              </tbody>
            </table>
          </div>
          <CodeBlock code={{
            curl:       `curl "https://api.symedu.in/api/v1/developer/sessions/?status=IN_PROGRESS&limit=50" \\\n  -H "X-API-Key: sym_live_your_key_here"`,
            python:     `r = requests.get(\n    "https://api.symedu.in/api/v1/developer/sessions/",\n    headers={"X-API-Key": "sym_live_your_key_here"},\n    params={"updated_after": last_seen, "limit": 200},\n    timeout=30,\n)\nr.raise_for_status()\nfor interview in r.json()["data"]:\n    print(interview["room_id"], interview["status"])`,
            javascript: `const query = new URLSearchParams({ updated_after: lastSeen, limit: "200" });\nconst res = await fetch(\n  \`https://api.symedu.in/api/v1/developer/sessions/?\${query}\`,\n  { headers: { "X-API-Key": "sym_live_your_key_here" } }\n);\nif (!res.ok) throw new Error(await res.text());\nconst { count, data } = await res.json();`,
            php:        `$res = $client->get("https://api.symedu.in/api/v1/developer/sessions/", [\n    "headers" => ["X-API-Key" => "sym_live_your_key_here"],\n    "query"   => ["updated_after" => $lastSeen, "limit" => 200]\n]);\n$interviews = json_decode($res->getBody(), true)["data"];`,
          }} />
          <JSONBlock label="200 OK" obj={{
            status: "success",
            count: 128,
            limit: 50,
            offset: 0,
            data: [{
              room_id: "e4a1f923-...",
              status: "IN_PROGRESS",
              progress: { current_question: 3, answered: 2, total_questions: 5 },
              candidate_email: "alice@company.com",
              candidate_metadata: { job_id: "SWE-042" },
              updated_at: "2026-04-25T10:17:31+00:00"
            }]
          }} />
        </Section>

        {/* === Analysis === */}
        <Section id="analysis" title="Get results">
          <div className="card flush ends">
            <EndpointRow method="GET" path="/api/v1/developer/sessions/{room_id}/analysis/" desc="Full Gemini AI analysis (available when analysis_status = DONE)" />
          </div>
          <CodeBlock code={{
            curl:   `curl https://api.symedu.in/api/v1/developer/sessions/{room_id}/analysis/ \\\n  -H "X-API-Key: sym_live_your_key_here"`,
            python: `import time\n\nwhile True:\n    r = requests.get(\n        f"https://api.symedu.in/api/v1/developer/sessions/{room_id}/analysis/",\n        headers={"X-API-Key": "sym_live_your_key_here"}\n    )\n    body = r.json()\n    if body["status"] == "success":\n        print("Score:", body["data"]["overall_score"])\n        break\n    time.sleep(5)  # poll every 5s`,
            javascript: `const poll = async (roomId, key) => {\n  while (true) {\n    const res = await fetch(\n      \`https://api.symedu.in/api/v1/developer/sessions/\${roomId}/analysis/\`,\n      { headers: { "X-API-Key": key } }\n    );\n    const body = await res.json();\n    if (body.status === "success") return body.data;\n    await new Promise(r => setTimeout(r, 5000));\n  }\n};`,
            php:    `// Prefer webhooks over polling in production\n$res = $client->get(".../analysis/", ["headers" => ["X-API-Key" => "..."]]);\n$analysis = json_decode($res->getBody(), true)["data"]["analysis"];`,
          }} />
          <JSONBlock label="200 OK" obj={{
            status: "success",
            data: {
              room_id: "e4a1f923-...",
              overall_score: 82,
              verdict: "HIRE",
              analysis: {
                summary: "Alice demonstrated strong problem-solving…",
                assessment_verdict: "YES",
                verdict: "HIRE",
                competency_breakdown: {
                  technical_skills: { score: 7.5, notes: "Solid depth on system design." },
                  communication: { score: 8.0, notes: "Clear and structured." },
                  problem_solving: { score: 8.2, notes: "Strong structured approach." },
                  cultural_fit: { score: 7.8, notes: "Collaborative tone." }
                },
                competency_scores: { communication: 80, problem_solving: 82, domain_knowledge: 75, confidence: 82 },
                skill_ladder: { level: "Emerging", score: 71, dimension_percentages: { clarity: 72, confidence: 82 } },
                per_question: [{ question_index: 0, score: 8.2, feedback: "Clear and relevant.", better_answer: "…", focus_area: "problem_solving" }]
              },
              conduct: { level: "REVIEW", times_left_page: 1, seconds_away: 12, paste_attempts: 0, spoken_percent: 94, ended_by: "candidate", events: [{ kind: "left", question_index: 1, seconds: 12, at: "2026-01-15T10:32:00Z" }] }
            }
          }} />
        </Section>

        {/* === Role fit === */}
        <Section id="role-fit" title="Role fit">
          <p>
            Turn this on when you create an interview, and the results also say which role the candidate seems to suit, with their own words as proof.
            It’s off unless you ask for it, and it never changes the score.
          </p>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Field</th><th>Type</th><th>What it does</th></tr></thead>
              <tbody>
                <Param name="role_fit" type="boolean" desc="Set to true to turn it on" />
                <Param name="roles" type="array" desc="The 2 to 6 roles you’re hiring for. Each is a title, or a title and description. Left out, we suggest roles" />
                <Param name="applied_for" type="string" desc="The role they applied for. It’s always compared, and marked in the results" />
              </tbody>
            </table>
          </div>
          <CodeBlock code={{
            curl: `curl -X POST https://api.symedu.in/api/v1/developer/sessions/ \\
  -H "X-API-Key: sym_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "set_id": "3f4a1b2c-...",
    "candidate_name": "Alice Smith",
    "candidate_email": "alice@company.com",
    "role_fit": true,
    "applied_for": "Software Engineer",
    "roles": [
      "Data Analyst",
      "Software Engineer",
      {"title": "Associate L2", "description": "Sells our courses to colleges, by phone and in person."}
    ]
  }'`,
            python: `response = requests.post(
    "https://api.symedu.in/api/v1/developer/sessions/",
    headers={"X-API-Key": "sym_live_your_key_here"},
    json={
        "set_id": "3f4a1b2c-...",
        "candidate_name": "Alice Smith",
        "candidate_email": "alice@company.com",
        "role_fit": True,
        "applied_for": "Software Engineer",
        "roles": [
            "Data Analyst",
            "Software Engineer",
            {"title": "Associate L2", "description": "Sells our courses to colleges, by phone and in person."},
        ],
    },
    timeout=60,
)
response.raise_for_status()`,
            javascript: `const res = await fetch("https://api.symedu.in/api/v1/developer/sessions/", {
  method: "POST",
  headers: { "X-API-Key": "sym_live_your_key_here", "Content-Type": "application/json" },
  body: JSON.stringify({
    set_id: "3f4a1b2c-...",
    candidate_name: "Alice Smith",
    candidate_email: "alice@company.com",
    role_fit: true,
    applied_for: "Software Engineer",
    roles: [
      "Data Analyst",
      "Software Engineer",
      { title: "Associate L2", description: "Sells our courses to colleges, by phone and in person." }
    ]
  })
});
if (!res.ok) throw new Error(await res.text());`,
            php: `$res = $client->post("https://api.symedu.in/api/v1/developer/sessions/", [
    "headers" => ["X-API-Key" => "sym_live_your_key_here"],
    "json"    => [
        "set_id"          => "3f4a1b2c-...",
        "candidate_name"  => "Alice Smith",
        "candidate_email" => "alice@company.com",
        "role_fit"        => true,
        "applied_for"     => "Software Engineer",
        "roles"           => [
            "Data Analyst",
            "Software Engineer",
            ["title" => "Associate L2", "description" => "Sells our courses to colleges, by phone and in person."],
        ],
    ]
]);`,
          }} />
          <Note>
            <strong>Use a description when the title doesn’t explain the job.</strong> We can’t know what “Associate L2” does at your company.
            In a bulk request, give these fields once for everyone. A candidate can have their own <code className="ic-code">applied_for</code>.
          </Note>
          <h3>What comes back</h3>
          <p>
            Look for <code className="ic-code">role_fit</code> inside <code className="ic-code">analysis</code>, both in <Link className="link" to="#analysis">Get results</Link> and
            in the <code className="ic-code">interview.completed</code> webhook. Roles are in order, best first.
          </p>
          <JSONBlock label="analysis.role_fit" obj={{
            status: "READY",
            best_role: "Data Analyst",
            close_call: false,
            applied_for: "Software Engineer",
            evidence: "FAIR",
            answers_used: 5,
            roles: [{
              title: "Data Analyst",
              fit: 56,
              level: "GOOD",
              applied_for: false,
              reason: "They cleaned two years of records and explained the result to a manager. Their SQL is still unknown.",
              needs: [
                { need: "Cleaning data", rating: 8, question_index: 0, quote: "I cleaned two years of hostel mess data in Excel", note: "They worked through a real, messy dataset.", ask_next: null },
                { need: "SQL querying", rating: null, question_index: null, quote: null, note: null, ask_next: "How would you find the ten largest customers from two tables?" }
              ]
            }]
          }} />
          <h3>What the fields mean</h3>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Field</th><th>Type</th><th>What it means</th></tr></thead>
              <tbody>
                <Param name="status" type="string" desc="READY, NOT_ENOUGH_SAID if they said too little to judge, or FAILED if we couldn’t compare roles. Only READY has roles. The rest of the results are complete either way" />
                <Param name="best_role" type="string or null" desc="The best match. Null when no role stood out" />
                <Param name="close_call" type="boolean" desc="True when the top two are 10 points apart or less. Show both: one interview can’t separate them" />
                <Param name="evidence" type="string" desc="How much they said: STRONG, FAIR or THIN" />
                <Param name="fit" type="integer" desc="0 to 100: how much of what the role needs they showed. The average of its ratings, with unproven needs as 0" />
                <Param name="level" type="string" desc="STRONG from 70, GOOD from 50, PARTIAL from 30, otherwise WEAK" />
                <Param name="rating" type="number or null" desc="0 to 10 for one need. Null means nothing they said showed it, which isn’t the same as being bad at it" />
                <Param name="quote" type="string or null" desc="The candidate’s own words. We check that they said them, and ignore a rating that has none" />
                <Param name="ask_next" type="string or null" desc="A question for your next round, when this need is unproven or could be stronger" />
              </tbody>
            </table>
          </div>
          <Note tone="gold">
            <strong>A suggestion, not a decision.</strong> It comes from one interview. We leave out the candidate’s name, email and metadata when comparing roles, but
            a person should still make the choice. If you show this to people, show the quotes and the unproven needs with it.
          </Note>
        </Section>

        {/* === In an app === */}
        <Section id="in-app" title="Show it in your app">
          <p>
            Interviews are held in English. Each question is read aloud and candidates answer by speaking, so the page needs the microphone. In a normal browser it asks for this itself. Inside your own app
            (a WebView), <strong>your app has to pass the permission on</strong>. Without that, candidates see “This app isn’t sharing its microphone” and can only type.
            The samples also let the page play sound by itself, which phones block in apps unless you allow it.
          </p>
          <Note>
            <strong>The simplest way:</strong> open the <code className="ic-code">room_url</code> in a Chrome Custom Tab on Android or SFSafariViewController on iPhone.
            The microphone then works with no extra code.
          </Note>
          <p>To use a WebView instead:</p>
          <CodeBlock code={{
            kotlin: `// AndroidManifest.xml needs these three lines:
// <uses-permission android:name="android.permission.INTERNET" />
// <uses-permission android:name="android.permission.RECORD_AUDIO" />
// <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
// Add this to the activity, so turning the phone does not reload the interview:
// android:configChanges="orientation|screenSize|keyboardHidden"

class InterviewActivity : ComponentActivity() {
    private var waiting: PermissionRequest? = null

    private val askForMic =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { allowed ->
            if (allowed) waiting?.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
            else waiting?.deny()
            waiting = null
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val webView = WebView(this)
        setContentView(webView)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.mediaPlaybackRequiresUserGesture = false // reads questions aloud
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                val isRoom = request.origin.host == "www.symedu.in"
                val wantsMic = PermissionRequest.RESOURCE_AUDIO_CAPTURE in request.resources
                if (isRoom && wantsMic) {
                    waiting = request
                    askForMic.launch(Manifest.permission.RECORD_AUDIO)
                } else {
                    request.deny()
                }
            }
        }
        webView.loadUrl(intent.getStringExtra("room_url")!!)
    }
}`,
            swift: `// Info.plist needs NSMicrophoneUsageDescription, for example:
// "Your interview answers are spoken aloud."

class InterviewViewController: UIViewController, WKUIDelegate {
    var roomURL: URL!

    override func viewDidLoad() {
        super.viewDidLoad()
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = [] // reads questions aloud

        let webView = WKWebView(frame: view.bounds, configuration: config)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.uiDelegate = self
        view.addSubview(webView)
        webView.load(URLRequest(url: roomURL))
    }

    // iOS 15 and later
    func webView(_ webView: WKWebView,
                 requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo,
                 type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        let allowed = origin.host == "www.symedu.in" && type == .microphone
        decisionHandler(allowed ? .grant : .deny)
    }
}`,
            reactnative: `// Android: add RECORD_AUDIO and MODIFY_AUDIO_SETTINGS to AndroidManifest.xml
// iPhone: add NSMicrophoneUsageDescription to Info.plist
import { useEffect, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

export function InterviewScreen({ roomUrl }) {
  const [ready, setReady] = useState(Platform.OS !== 'android');

  useEffect(() => {
    if (Platform.OS === 'android') {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO)
        .finally(() => setReady(true));
    }
  }, []);

  if (!ready) return null;
  return (
    <WebView
      source={{ uri: roomUrl }}
      domStorageEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
    />
  );
}`,
            flutter: `// Packages: webview_flutter, permission_handler
// Android: add RECORD_AUDIO and MODIFY_AUDIO_SETTINGS to AndroidManifest.xml
// iPhone: add NSMicrophoneUsageDescription to Info.plist, and turn on
// PERMISSION_MICROPHONE in the Podfile (see permission_handler)
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

// iPhone: let the page read its questions aloud
final params = WebViewPlatform.instance is WebKitWebViewPlatform
    ? WebKitWebViewControllerCreationParams(
        allowsInlineMediaPlayback: true,
        mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{},
      )
    : const PlatformWebViewControllerCreationParams();

final controller = WebViewController.fromPlatformCreationParams(
  params,
  onPermissionRequest: (request) async {
    final mic = await Permission.microphone.request();
    if (mic.isGranted) {
      await request.grant();
    } else {
      await request.deny();
    }
  },
)
  ..setJavaScriptMode(JavaScriptMode.unrestricted)
  ..loadRequest(Uri.parse(roomUrl));

// Android: the same
final platform = controller.platform;
if (platform is AndroidWebViewController) {
  platform.setMediaPlaybackRequiresUserGesture(false);
}

// Then show it with: WebViewWidget(controller: controller)`,
          }} />
          <p>
            Give the WebView the whole screen, and don’t open other screens or apps over it: that counts as leaving the page.
            On a website, link to the <code className="ic-code">room_url</code>. It doesn’t open inside an iframe.
          </p>
        </Section>

        {/* === Status in the address === */}
        <Section id="address" title="Status in the address">
          <p>
            The interview page always shows its status in its own address. An app that holds the page can read it there and knows when to close it.
            When the interview ends the page loads once more, so apps that only notice page loads see it too.
          </p>
          <div className="addr"><code>https://www.symedu.in/interview-room/e4a1f923-…<wbr />?room_id=e4a1f923-…<wbr />&amp;<b>status/COMPLETED</b></code></div>
          <p>
            It ends with <code className="ic-code">status/PENDING</code>, <code className="ic-code">status/IN_PROGRESS</code>,{' '}
            <code className="ic-code">status/COMPLETED</code> or <code className="ic-code">status/EXPIRED</code>. If someone edits it, the page puts it right.
          </p>
          <h3>Send the candidate back to you</h3>
          <p>
            Give a <code className="ic-code">return_url</code> when you create the interview, or save one for a key under <Link className="link" to="/api-keys">API keys</Link>.
            When the interview ends, the candidate sees a short thank-you and goes to that address, with these five fields added. Your own fields are kept.
          </p>
          <div className="addr"><code>https://your-site.com/interview-done<wbr />?room_id=e4a1f923-…<wbr />&amp;<b>status=COMPLETED</b><wbr />&amp;ended_by=candidate<wbr />&amp;at=1777112649<wbr />&amp;signature=5f1c…</code></div>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Field</th><th>Type</th><th>What it means</th></tr></thead>
              <tbody>
                <Param name="room_id" type="uuid" desc="The interview" />
                <Param name="status" type="string" desc="COMPLETED or EXPIRED" />
                <Param name="ended_by" type="string" desc="candidate, leaves or abandoned. Empty for expired links" />
                <Param name="at" type="integer" desc="When it reached this status, in seconds since 1970" />
                <Param name="signature" type="string" desc="Proves that we wrote the values above" />
              </tbody>
            </table>
          </div>
          <Note><strong>If you open the interview in a browser, use this.</strong> A website can’t read the address of another tab, but it can read the address of its own page when the candidate returns. The same goes for an app that uses a Chrome Custom Tab or SFSafariViewController: give an <code className="ic-code">https://</code> <code className="ic-code">return_url</code> that opens your app (an App Link or Universal Link).</Note>
          <h3>Notice the end in your app</h3>
          <CodeBlock code={{
            kotlin: `// The address changes while the interview runs, and the page loads again when it ends
webView.webViewClient = object : WebViewClient() {
    override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
        if (url.endsWith("status/COMPLETED") || url.endsWith("status/EXPIRED")) {
            interviewIsOver() // ask your server for the result
        }
    }
}`,
            swift: `// Keep a reference to the observation for as long as the web view is on screen
observation = webView.observe(\\.url, options: [.new]) { [weak self] webView, _ in
    guard let url = webView.url?.absoluteString,
          url.hasSuffix("status/COMPLETED") || url.hasSuffix("status/EXPIRED") else { return }
    self?.interviewIsOver() // ask your server for the result
}`,
            reactnative: `<WebView
  source={{ uri: roomUrl }}
  onNavigationStateChange={({ url }) => {
    if (/status\\/(COMPLETED|EXPIRED)$/.test(url)) {
      interviewIsOver(); // ask your server for the result
    }
  }}
  // ...and the microphone settings from "Show it in your app"
/>`,
            flutter: `controller.setNavigationDelegate(NavigationDelegate(
  onUrlChange: (change) {
    final url = change.url ?? '';
    if (url.endsWith('status/COMPLETED') || url.endsWith('status/EXPIRED')) {
      interviewIsOver(); // ask your server for the result
    }
  },
));`,
          }} />
          <h3>Check that it’s real</h3>
          <Note tone="gold">Anyone can type an address. Use it to move your screens along, but before you record a result, ask for the status from your server, wait for the webhook, or check the signature on your <code className="ic-code">return_url</code>. Never put your API key or webhook secret in an app.</Note>
          <p>
            To check a <code className="ic-code">return_url</code>, join the first four fields with full stops, then compare the HMAC-SHA256 made with your webhook secret. A changed address never matches.
          </p>
          <CodeBlock code={{
            python: `import hashlib, hmac
from urllib.parse import parse_qs, urlsplit

SECRET = "your_webhook_secret_here"  # on your server only, never in an app

def interview_status(url):
    """The interview's status, or None if the address was not made by us."""
    query = parse_qs(urlsplit(url).query, keep_blank_values=True)
    room_id, status, ended_by, at, signature = (
        query.get(name, [""])[0] for name in ("room_id", "status", "ended_by", "at", "signature")
    )
    message = f"{room_id}.{status}.{ended_by}.{at}"
    expected = hmac.new(SECRET.encode(), message.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature.encode(), expected.encode()):
        return None
    return {"room_id": room_id, "status": status, "ended_by": ended_by}`,
            javascript: `import crypto from "crypto";

const SECRET = "your_webhook_secret_here"; // on your server only, never in an app

// The interview's status, or null if the address was not made by us
function interviewStatus(url) {
  const query = new URL(url).searchParams;
  const [room_id, status, ended_by, at, signature] =
    ["room_id", "status", "ended_by", "at", "signature"].map((name) => query.get(name) ?? "");
  const expected = crypto.createHmac("sha256", SECRET)
    .update(\`\${room_id}.\${status}.\${ended_by}.\${at}\`).digest("hex");
  const sent = Buffer.from(signature), ours = Buffer.from(expected);
  if (sent.length !== ours.length || !crypto.timingSafeEqual(sent, ours)) return null;
  return { room_id, status, ended_by };
}`,
            php: `<?php
$secret = "your_webhook_secret_here"; // on your server only, never in an app

// The interview's status, or null if the address was not made by us
function interview_status(string $url, string $secret): ?array {
    parse_str(parse_url($url, PHP_URL_QUERY) ?? "", $q);
    $q += ["room_id" => "", "status" => "", "ended_by" => "", "at" => "", "signature" => ""];
    $message  = "{$q['room_id']}.{$q['status']}.{$q['ended_by']}.{$q['at']}";
    $expected = hash_hmac("sha256", $message, $secret);
    if (!hash_equals($expected, $q["signature"])) return null;
    return ["room_id" => $q["room_id"], "status" => $q["status"], "ended_by" => $q["ended_by"]];
}`,
          }} />
          <p>
            Candidates sometimes close the page before it ends. The <Link className="link" to="#webhooks">webhook</Link> still arrives then, so use it for your records
            and the address for what the candidate sees. The score is never in the address, because the candidate can read it.
          </p>
        </Section>

        {/* === Conduct === */}
        <Section id="conduct" title="Interview conduct">
          <p>
            The room notes when a candidate leaves the page, tries to copy or paste, reloads, or moves to another device. The analysis, status and
            webhook responses carry this as <code className="ic-code">conduct</code>, with a <code className="ic-code">level</code> of{' '}
            <code className="ic-code">CLEAR</code>, <code className="ic-code">REVIEW</code> or <code className="ic-code">HIGH</code>. It never changes the score,
            and it is <code className="ic-code">null</code> for interviews held before this was added.
          </p>
          <p>
            Set <code className="ic-code">max_leaves</code> on a question set to choose how many times a candidate can leave before the interview ends
            (default 3, and 0 means never). <code className="ic-code">ended_by</code> is then <code className="ic-code">leaves</code>; it is{' '}
            <code className="ic-code">abandoned</code> when the candidate never came back, and <code className="ic-code">candidate</code> otherwise.
          </p>
        </Section>

        {/* === Run analysis (API key) === */}
        <Section id="run-analysis" title="Analyse again">
          <p>
            Starts Gemini analysis for a <strong>COMPLETED</strong> session.
            First-time runs work when analysis is <code className="ic-code">PENDING</code> or <code className="ic-code">FAILED</code>.
            To replace an existing report, send <code className="ic-code">{"{ \"regenerate\": true }"}</code> or <code className="ic-code">?regenerate=true</code>
            — required when <code className="ic-code">analysis_status</code> is already <code className="ic-code">DONE</code>.
            Scoring aligns with the main SYM interview pipeline (competency breakdown + skill ladder).
          </p>
          <div className="card flush ends">
            <EndpointRow method="POST" path="/api/v1/developer/sessions/{room_id}/run-analysis/" desc="Run or regenerate analysis (X-API-Key)" />
          </div>
          <CodeBlock code={{
            curl:
              `# First run (or retry after failure):\ncurl -X POST "https://api.symedu.in/api/v1/developer/sessions/{room_id}/run-analysis/" \\\n  -H "X-API-Key: sym_live_your_key_here" \\\n  -H "Content-Type: application/json" -d "{}"\n\n# Replace existing analysis:\ncurl -X POST "https://api.symedu.in/api/v1/developer/sessions/{room_id}/run-analysis/?regenerate=true" \\\n  -H "X-API-Key: sym_live_your_key_here"`,
            python:
              `requests.post(\n    f"https://api.symedu.in/api/v1/developer/sessions/{room_id}/run-analysis/",\n    headers={"X-API-Key": "sym_live_your_key_here"},\n    json={"regenerate": True},  # omit or False for first run\n    timeout=120,\n).json()`,
            javascript:
              `await fetch(\`\${base}/sessions/\${roomId}/run-analysis/\`, {\n  method: "POST",\n  headers: { "X-API-Key": key, "Content-Type": "application/json" },\n  body: JSON.stringify({ regenerate: true }),\n});`,
          }} />
        </Section>

        {/* === Progress reports === */}
        <Section id="progress-reports" title="Progress reports">
          <p>
            Generate a senior-coach style guidance report (structured, student-facing) for 1–5 <strong>COMPLETED</strong> sessions in one request.
            Sessions are analyzed in <strong>chronological order by completion time</strong>.
            Each session gets its own persisted report row; use <code className="ic-code">report_id</code> from the response for later retrieval.
            Async mode returns <code className="ic-code">202</code> — poll <code className="ic-code">GET …/progress-reports/?batch_id=…</code> until each row is <code className="ic-code">DONE</code> or <code className="ic-code">FAILED</code>.
          </p>
          <div className="card flush ends">
            <EndpointRow method="POST" path="/api/v1/developer/progress-reports/" desc="Body: { session_room_ids: [uuid,…] } — max 5 (X-API-Key)" />
            <EndpointRow method="GET" path="/api/v1/developer/progress-reports/?batch_id={batch_id}" desc="List rows for a batch (polling)" />
            <EndpointRow method="GET" path="/api/v1/developer/progress-reports/{report_id}/" desc="Fetch stored JSON report by id" />
            <EndpointRow method="DELETE" path="/api/v1/developer/progress-reports/{report_id}/" desc="Delete a stored progress report row" />
            <EndpointRow method="GET" path="/api/v1/developer/sessions/{room_id}/progress-report/" desc="Latest progress report for a room" />
            <EndpointRow method="POST" path="/api/v1/developer/sessions/{room_id}/progress-report/run/" desc="Generate or regenerate latest progress report (regenerate=true if already DONE)" />
          </div>
          <CodeBlock code={{
            curl:
              '# Start batch\ncurl -X POST "https://api.symedu.in/api/v1/developer/progress-reports/" \\\n  -H "X-API-Key: sym_live_your_key_here" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"session_room_ids":["uuid1","uuid2"]}\'\n\n# Poll\ncurl "https://api.symedu.in/api/v1/developer/progress-reports/?batch_id=BATCH_UUID" \\\n  -H "X-API-Key: sym_live_your_key_here"',
            python:
              'import requests\nr = requests.post(\n  "https://api.symedu.in/api/v1/developer/progress-reports/",\n  headers={"X-API-Key": "...", "Content-Type": "application/json"},\n  json={"session_room_ids": ["uuid1", "uuid2"]},\n  timeout=180,\n)\nprint(r.status_code, r.json())',
            javascript:
              'await fetch(base + "/api/v1/developer/progress-reports/", {\n  method: "POST",\n  headers: { "X-API-Key": key, "Content-Type": "application/json" },\n  body: JSON.stringify({ session_room_ids: [roomId1, roomId2] }),\n});',
          }} />
          <p>
            Portal (JWT): same paths under <code className="ic-code">/api/v1/dev-portal/</code>. Session detail includes{' '}
            <code className="ic-code">progress_report_latest</code> summary; use the Progress reports page to submit batches interactively.
          </p>
        </Section>

        {/* === Transcript === */}
        <Section id="transcript" title="Get the transcript">
          <div className="card flush ends">
            <EndpointRow method="GET" path="/api/v1/developer/sessions/{room_id}/transcript/" desc="Raw Q&A — available immediately after completion" />
          </div>
          <CodeBlock code={{
            curl:       `curl https://api.symedu.in/api/v1/developer/sessions/{room_id}/transcript/ \\\n  -H "X-API-Key: sym_live_your_key_here"`,
            python:     `r = requests.get(".../transcript/", headers={"X-API-Key": "..."})\nfor a in r.json()["data"]["answers"]:\n    print(f"Q{a['question_index']+1}:", a["answer_text"])`,
            javascript: `const { data } = await (await fetch(\`.../transcript/\`, { headers: { "X-API-Key": "..." } })).json();\ndata.answers.forEach(a => console.log(\`Q\${a.question_index+1}:\`, a.answer_text));`,
            php:        `$answers = json_decode($client->get(".../transcript/", [...])->getBody(), true)["data"]["answers"];`,
          }} />
        </Section>

        {/* === Webhooks === */}
        <Section id="webhooks" title="Webhooks">
          <p>
            A webhook tells your server the moment something happens, so you don’t have to keep asking. It’s optional. When an interview ends
            we send <code className="ic-code">interview.ended</code>, and your platform decides what to do next.
          </p>
          <h3>Choose what to receive</h3>
          <p>
            Save an address and pick events for a key under <Link className="link" to="/api-keys">API keys</Link>. Every new interview made with that key uses them.
            To choose for one interview, send <code className="ic-code">webhook_url</code> and <code className="ic-code">webhook_events</code> when you create it.
            An empty list sends nothing. Interviews that already exist keep what they were created with.
          </p>
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Event</th><th>Also included</th><th>When we send it</th></tr></thead>
              <tbody>
                <Param name="interview.started" type="–" desc="The candidate has begun" />
                <Param name="interview.ended" type="conduct" desc="As soon as the interview is over: finished, ended for leaving the page, or abandoned. ended_by says which. The score comes later" />
                <Param name="interview.completed" type="analysis, conduct" desc="The results are ready, usually within a minute of the end" />
                <Param name="interview.analysis_failed" type="–" desc="The answers couldn’t be scored. They are saved, so you can run the analysis again" />
                <Param name="interview.expired" type="–" desc="The link ran out before the candidate started" />
                <Param name="progress_report.ready" type="report, its IDs" desc="A progress report you asked for is written. It arrives in progress_report, with report_id and batch_id" />
              </tbody>
            </table>
          </div>
          <Note>If you give an address and never choose events, you get <code className="ic-code">interview.completed</code> and <code className="ic-code">progress_report.ready</code>, as before.</Note>
          <h3>What we send</h3>
          <p>
            A POST request with a JSON body. Interview events carry the same fields as <Link className="link" to="#status">Track an interview</Link>,
            so <code className="ic-code">candidate_metadata</code> brings back your own IDs.
          </p>
          <JSONBlock label="interview.ended" obj={{
            id: "0b6f6a52-6f0e-4b7c-9a43-6a1f0d7f3c11",
            event: "interview.ended",
            sent_at: "2026-04-25T10:24:09+00:00",
            room_id: "e4a1f923-c2b4-4d91-a7f3-8b0e2d1c9a56",
            status: "COMPLETED",
            ended_by: "candidate",
            progress: { current_question: null, answered: 5, total_questions: 5 },
            candidate_name: "Alice Smith",
            candidate_email: "alice@company.com",
            candidate_metadata: { job_id: "SWE-042" },
            analysis_status: "PENDING",
            overall_score: null,
            verdict: null,
            started_at: "2026-04-25T10:12:04+00:00",
            completed_at: "2026-04-25T10:24:09+00:00",
            duration_seconds: 725,
            conduct: { level: "CLEAR", times_left_page: 0 }
          }} />
          <div className="card flush">
            <table className="tbl params stackable">
              <thead><tr><th>Header</th><th>Value</th><th>What it’s for</th></tr></thead>
              <tbody>
                <Param name="X-SYM-Event" type="string" desc="The event’s name, such as interview.ended" />
                <Param name="X-SYM-Delivery" type="uuid" desc="The event’s id. It stays the same when we try again" />
                <Param name="X-SYM-Signature" type="string" desc="sha256= and then the HMAC-SHA256 of the exact body, in hex, made with your webhook secret" />
              </tbody>
            </table>
          </div>
          <h3>Receive it</h3>
          <Note tone="gold">Check <code className="ic-code">X-SYM-Signature</code> before you trust an event, and compare it in constant time as these examples do. Use the body exactly as it arrived.</Note>
          <CodeBlock code={{
            python: `import hashlib, hmac
from flask import Flask, abort, request

app = Flask(__name__)
SECRET = "your_webhook_secret_here"

@app.post("/hooks/sym")
def sym_webhook():
    expected = "sha256=" + hmac.new(
        SECRET.encode(), request.get_data(), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(request.headers.get("X-SYM-Signature", ""), expected):
        abort(400)

    event = request.get_json()
    if already_handled(event["id"]):      # the same event can arrive twice
        return "", 200

    if event["event"] == "interview.ended":
        mark_finished(event["room_id"], event["ended_by"])
    elif event["event"] == "interview.completed":
        save_result(event["room_id"], event["overall_score"], event["verdict"])
    return "", 200                        # accept events you don't use, too`,
            javascript: `import crypto from "crypto";
import express from "express";

const app = express();
const SECRET = "your_webhook_secret_here";

app.post("/hooks/sym", express.raw({ type: "application/json" }), async (req, res) => {
  const sent = Buffer.from(req.get("X-SYM-Signature") ?? "");
  const expected = Buffer.from(
    "sha256=" + crypto.createHmac("sha256", SECRET).update(req.body).digest("hex")
  );
  if (sent.length !== expected.length || !crypto.timingSafeEqual(sent, expected))
    return res.sendStatus(400);

  const event = JSON.parse(req.body);
  if (await alreadyHandled(event.id)) return res.sendStatus(200); // can arrive twice

  if (event.event === "interview.ended") {
    await markFinished(event.room_id, event.ended_by);
  } else if (event.event === "interview.completed") {
    await saveResult(event.room_id, event.overall_score, event.verdict);
  }
  res.sendStatus(200); // accept events you don't use, too
});`,
            php: `<?php
$secret   = "your_webhook_secret_here";
$payload  = file_get_contents("php://input");
$expected = "sha256=" . hash_hmac("sha256", $payload, $secret);
if (!hash_equals($expected, $_SERVER["HTTP_X_SYM_SIGNATURE"] ?? "")) {
    http_response_code(400);
    exit;
}

$event = json_decode($payload, true);
if (!already_handled($event["id"])) {     // the same event can arrive twice
    if ($event["event"] === "interview.ended") {
        mark_finished($event["room_id"], $event["ended_by"]);
    } elseif ($event["event"] === "interview.completed") {
        save_result($event["room_id"], $event["overall_score"], $event["verdict"]);
    }
}
http_response_code(200);                  // accept events you don't use, too`,
            curl: `# Try your own server with a signed event
BODY='{"id":"test-1","event":"interview.ended","room_id":"e4a1f923","ended_by":"candidate"}'
SIGNATURE=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "your_webhook_secret_here" | sed 's/^.* //')

curl -X POST https://your-app.com/hooks/sym \\
  -H "Content-Type: application/json" \\
  -H "X-SYM-Event: interview.ended" \\
  -H "X-SYM-Signature: sha256=$SIGNATURE" \\
  -d "$BODY"`,
          }} />
          <h3>If your server doesn’t answer</h3>
          <p>
            Reply with any 2xx status within 10 seconds, and do slow work afterwards. Otherwise we try again after 30 seconds, 2 minutes, 10 minutes, 1 hour,
            6 hours and 16 hours, then stop. A 307 or 308 redirect is followed; other redirects count as a failure. The address must be reachable from the internet.
          </p>
          <p>
            An event can arrive twice or out of order. Use <code className="ic-code">id</code> to ignore repeats. Each interview’s page in this portal shows what we sent in the
            last 30 days and lets you send it again. If you can’t afford to miss a change, also check <Link className="link" to="#list">List interviews</Link> now and then.
          </p>
        </Section>
        {/* === Portal === */}
        <Section id="portal" title="Portal API">
          <p>
            These endpoints use JWT Bearer tokens from login, not API keys. Used by this portal dashboard.
          </p>
          <div className="card flush ends">
              <EndpointRow method="POST" path="/api/v1/dev-portal/auth/login/" desc="Obtain JWT access + refresh tokens" />
              <EndpointRow method="GET"  path="/api/v1/dev-portal/dashboard/" desc="Usage statistics and quota" />
              <EndpointRow method="GET"  path="/api/v1/dev-portal/sets/" desc="List question sets" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/sets/" desc="Create a question set" />
              <EndpointRow method="PUT"  path="/api/v1/dev-portal/sets/{id}/questions/" desc="Replace all questions in a set" />
              <EndpointRow method="GET"  path="/api/v1/dev-portal/api-keys/" desc="List API keys" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/api-keys/" desc="Create an API key" />
              <EndpointRow method="PATCH" path="/api/v1/dev-portal/api-keys/{id}/" desc="Rename a key, turn it on or off, or set its webhook_url, webhook_events and return_url" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/api-keys/{id}/test-webhook/" desc="Send a webhook.test event now and see the answer" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/webhook-deliveries/{id}/resend/" desc="Send an event again" />
              <EndpointRow method="GET"  path="/api/v1/dev-portal/sessions/" desc="List sessions (filterable by status, set)" />
              <EndpointRow method="GET"  path="/api/v1/dev-portal/sessions/{room_id}/" desc="Full session detail with analysis" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/sessions/{room_id}/run-analysis/" desc="Run / regenerate analysis (JWT). Body regenerate: true when analysis already DONE" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/progress-reports/" desc="Batch progress reports (1–5 session_room_ids)" />
              <EndpointRow method="GET" path="/api/v1/dev-portal/progress-reports/?batch_id={batch_id}" desc="Poll batch status" />
              <EndpointRow method="GET" path="/api/v1/dev-portal/progress-reports/{report_id}/" desc="Fetch one stored progress report" />
              <EndpointRow method="DELETE" path="/api/v1/dev-portal/progress-reports/{report_id}/" desc="Delete one stored progress report" />
              <EndpointRow method="GET" path="/api/v1/dev-portal/sessions/{room_id}/progress-report/" desc="Latest progress report for a session" />
              <EndpointRow method="POST" path="/api/v1/dev-portal/sessions/{room_id}/progress-report/run/" desc="Generate/regenerate latest progress report for a session" />
          </div>
        </Section>

        {/* === Errors === */}
        <Section id="errors" title="Errors">
          <div className="card flush">
            <table className="tbl stackable">
              <thead><tr><th>Code</th><th>Name</th><th>What it means</th></tr></thead>
              <tbody>
                {[
                  ['400', 'Bad Request',      'Missing or invalid fields. errors names each one'],
                  ['401', 'Unauthorized',     'Invalid or missing X-API-Key'],
                  ['404', 'Not Found',        'Session or set not owned by you'],
                  ['409', 'Conflict',         'Session already completed or started'],
                  ['410', 'Gone',             'Room URL has expired'],
                  ['429', 'Too Many Requests','Rate limit exceeded — wait for the Retry-After seconds (per-minute limit)'],
                  ['500', 'Server Error',     'Analysis failed — POST to /run-analysis/ to try again'],
                ].map(([code, name, desc]) => (
                  <tr key={code}><td><code className="ic-code">{code}</code></td><td data-l="Name" className="main">{name}</td><td data-l="What it means">{desc}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Per-day and per-month limits count sessions created, with either{' '}
            <code className="ic-code">POST /sessions/</code> or <code className="ic-code">POST /sessions/bulk/</code>,
            and reset at midnight UTC. The same limits apply to sandbox keys.
          </p>
        </Section>

        </div>
      </div>
    </div>
    </LanguageProvider>
  );
};

export default Docs;

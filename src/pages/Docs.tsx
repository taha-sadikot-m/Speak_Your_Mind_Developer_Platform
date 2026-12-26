import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CodeBlock, JSONBlock, LanguageProvider } from '../components/Code';
import { CopyLine, Note, PageHead } from '../components/ui';

const Param: React.FC<{ name: string; type: string; required?: boolean; desc: string }> = ({ name, type, required, desc }) => (
  <tr>
    <td><code>{name}</code>{required && <small>Required</small>}</td>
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
  { id: 'status', label: 'Get status' },
  { id: 'analysis', label: 'Get results' },
  { id: 'in-app', label: 'Show it in your app' },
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
                <Param name="webhook_url"         type="string"         desc="URL to POST the analysis to when complete" />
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
        <Section id="status" title="Get interview status">
          <div className="card flush ends">
            <EndpointRow method="GET" path="/api/v1/developer/sessions/{room_id}/" desc="Returns current status without full analysis" />
          </div>
          <CodeBlock code={{
            curl:       `curl https://api.symedu.in/api/v1/developer/sessions/{room_id}/ \\\n  -H "X-API-Key: sym_live_your_key_here"`,
            python:     `r = requests.get(\n    f"https://api.symedu.in/api/v1/developer/sessions/{room_id}/",\n    headers={"X-API-Key": "sym_live_your_key_here"}\n)\nprint(r.json()["data"]["status"])  # PENDING | IN_PROGRESS | COMPLETED | EXPIRED`,
            javascript: `const { data } = await (await fetch(\n  \`https://api.symedu.in/api/v1/developer/sessions/\${roomId}/\`,\n  { headers: { "X-API-Key": "sym_live_your_key_here" } }\n)).json();\nconsole.log(data.status);`,
            php:        `$res = $client->get(".../{$roomId}/", ["headers" => ["X-API-Key" => "..."]]);\n$status = json_decode($res->getBody(), true)["data"]["status"];`,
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

        {/* === In an app === */}
        <Section id="in-app" title="Show it in your app">
          <p>
            Candidates answer by speaking, so the page needs the microphone. In a normal browser it asks for this itself. Inside your own app
            (a WebView), <strong>your app has to pass the permission on</strong>. Without that, candidates see “This app isn’t sharing its microphone” and can only type.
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

final controller = WebViewController(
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

// Then show it with: WebViewWidget(controller: controller)`,
          }} />
          <p>
            Give the WebView the whole screen, and don’t open other screens or apps over it: that counts as leaving the page.
            On a website, link to the <code className="ic-code">room_url</code>. It doesn’t open inside an iframe.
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
            When a <code className="ic-code">webhook_url</code> is provided at session creation, SYM POSTs the full analysis to it when ready.
            Payloads are signed with HMAC-SHA256 using your webhook secret — always verify the signature before trusting the payload.
          </p>
          <Note tone="gold">Check the <code className="ic-code">X-SYM-Signature</code> header with a constant-time comparison, as these examples do. A plain comparison can leak the signature.</Note>
          <CodeBlock code={{
            python: `import hmac, hashlib\nfrom flask import Flask, request, abort\n\napp = Flask(__name__)\nSECRET = "your_webhook_secret_here"\n\n@app.route("/hooks/sym", methods=["POST"])\ndef sym_webhook():\n    sig = request.headers.get("X-SYM-Signature", "")\n    expected = "sha256=" + hmac.new(\n        SECRET.encode(), request.data, hashlib.sha256\n    ).hexdigest()\n    if not hmac.compare_digest(sig, expected):\n        abort(400, "Invalid signature")\n    payload = request.json\n    print(payload["verdict"], payload["overall_score"])\n    return "", 200`,
            javascript: `import crypto from "crypto";\nimport express from "express";\n\nconst app = express();\nconst SECRET = "your_webhook_secret_here";\n\napp.post("/hooks/sym", express.raw({ type: "application/json" }), (req, res) => {\n  const sig = req.headers["x-sym-signature"] ?? "";\n  const expected = "sha256=" + crypto\n    .createHmac("sha256", SECRET)\n    .update(req.body)\n    .digest("hex");\n  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))\n    return res.sendStatus(400);\n  const { verdict, overall_score } = JSON.parse(req.body);\n  console.log(verdict, overall_score);\n  res.sendStatus(200);\n});`,
            php: `<?php\n$secret  = "your_webhook_secret_here";\n$payload = file_get_contents("php://input");\n$sig     = $_SERVER["HTTP_X_SYM_SIGNATURE"] ?? "";\n$expected = "sha256=" . hash_hmac("sha256", $payload, $secret);\nif (!hash_equals($expected, $sig)) {\n    http_response_code(400);\n    exit("Invalid signature");\n}\n$data = json_decode($payload, true);\nerror_log($data["verdict"]);\nhttp_response_code(200);`,
            curl: `# Webhook payload example\ncurl -X POST https://your-app.com/hooks/sym \\\n  -H "Content-Type: application/json" \\\n  -H "X-SYM-Signature: sha256=<hmac>" \\\n  -H "X-SYM-Event: interview.completed" \\\n  -d '{"event":"interview.completed","verdict":"HIRE","overall_score":82}'`,
          }} />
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
                  ['400', 'Bad Request',      'Missing or invalid fields'],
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

import React, { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Stamp, Loader2, AlertTriangle, ShieldCheck, FileWarning, RotateCcw } from "lucide-react";

/* ---------- Design tokens (YCC ledger identity) ---------- */
const C = {
  navy: "#0B2545",
  navyDeep: "#071A33",
  teal: "#145C54",
  gold: "#C9A227",
  goldDeep: "#A9841A",
  paper: "#F6F1E4",
  paperDark: "#EDE5D0",
  ink: "#211D14",
  inkSoft: "#5B5344",
  line: "#D8CBA8",
  green: "#2F7D4F",
  amber: "#B5791A",
  red: "#A63A3A",
};

const FONTS = (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
    .ycc-display { font-family: 'Fraunces', serif; }
    .ycc-body { font-family: 'Inter', sans-serif; }
    .ycc-mono { font-family: 'IBM Plex Mono', monospace; }
    .ycc-field:focus { outline: none; border-color: ${C.teal} !important; box-shadow: 0 0 0 3px rgba(20,92,84,0.12); }
    .ycc-rail-item { transition: all 0.25s ease; }
    .ycc-btn-press:active { transform: translateY(1px); }
    @keyframes stampIn { 0% { opacity:0; transform: scale(2.2) rotate(-14deg);} 60%{opacity:1; transform: scale(0.94) rotate(-9deg);} 100%{opacity:1; transform: scale(1) rotate(-8deg);} }
    .ycc-stamp { animation: stampIn 0.5s ease-out; }
  `}</style>
);

/* ---------- The 13-point ledger ---------- */
const LEDGER = [
  "Name & Contact Details",
  "Student Country",
  "Study Level (Result, Subject, Medium)",
  "Intended UK Institutes",
  "English Level",
  "Recommendation",
  "CV / SOP",
  "Intended Course Level",
  "MRes / DBA Special Criteria",
  "Financial Readiness",
  "Intake",
  "Final Outcome",
  "Visa Eligibility Checklist",
];

const STEPS = [
  { title: "Student & Country", ledgerIds: [1, 2] },
  { title: "Academic Background", ledgerIds: [3] },
  { title: "Course & Institutes", ledgerIds: [4, 8, 9] },
  { title: "English Proficiency", ledgerIds: [5] },
  { title: "Documents & Recommendation", ledgerIds: [6, 7] },
  { title: "Finance & Intake", ledgerIds: [10, 11] },
  { title: "Review Case File", ledgerIds: [] },
];

const empty = {
  name: "", address: "", email: "", phone: "", country: "",
  priorQualification: "", result: "", subjectBackground: "", mediumOfStudy: "English",
  targetInstitutes: "", courseLevel: "Bachelor", specialCategory: "None", specialCategoryNotes: "",
  englishTest: "IELTS", englishScore: "", englishWaiver: "",
  recommendation: "", cvStatus: "Ready", sopStatus: "Ready", docNotes: "",
  fundsAvailable: "", sponsorType: "Self / Parents", evidenceReady: "Yes", intakeMonth: "January", intakeYear: "2027",
};

/* ---------- small field components ---------- */
function Field({ label, required, children, hint }) {
  return (
    <label className="block mb-5">
      <span className="ycc-body text-sm font-semibold" style={{ color: C.navy }}>
        {label}{required && <span style={{ color: C.red }}> *</span>}
      </span>
      {hint && <span className="ycc-body block text-xs mt-0.5" style={{ color: C.inkSoft }}>{hint}</span>}
      <div className="mt-2">{children}</div>
    </label>
  );
}

const inputStyle = {
  width: "100%", padding: "10px 12px", borderRadius: "6px",
  border: `1.5px solid ${C.line}`, background: "#FFFDF8", color: C.ink, fontSize: "14.5px",
};

function TextInput(props) {
  return <input className="ycc-body ycc-field" style={inputStyle} {...props} />;
}
function TextArea(props) {
  return <textarea className="ycc-body ycc-field" style={{ ...inputStyle, resize: "vertical" }} rows={3} {...props} />;
}
function Select({ children, ...props }) {
  return <select className="ycc-body ycc-field" style={inputStyle} {...props}>{children}</select>;
}
function Pills({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            type="button"
            key={opt}
            onClick={() => onChange(opt)}
            className="ycc-body ycc-btn-press"
            style={{
              padding: "7px 14px", borderRadius: "999px", fontSize: "13.5px", fontWeight: 600,
              border: `1.5px solid ${active ? C.teal : C.line}`,
              background: active ? C.teal : "#FFFDF8",
              color: active ? "#fff" : C.inkSoft, cursor: "pointer",
            }}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- status chip for results ---------- */
function statusColor(status) {
  const s = (status || "").toLowerCase();
  if (s.includes("not") || s.includes("risk") || s.includes("fail")) return C.red;
  if (s.includes("condition") || s.includes("pending")) return C.amber;
  if (s.includes("eligible") || s.includes("met") || s.includes("ready")) return C.green;
  return C.inkSoft;
}
function StatusChip({ status }) {
  const col = statusColor(status);
  return (
    <span
      className="ycc-mono"
      style={{
        fontSize: "11px", fontWeight: 600, padding: "3px 9px", borderRadius: "4px",
        color: col, background: `${col}1A`, border: `1px solid ${col}55`, whiteSpace: "nowrap",
      }}
    >
      {status || "—"}
    </span>
  );
}

export default function App() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState(empty);
  const [phase, setPhase] = useState("form"); // form | loading | result | error
  const [result, setResult] = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const set = (k) => (e) => setData((d) => ({ ...d, [k]: e.target?.value ?? e }));

  const completedIds = new Set(STEPS.slice(0, step).flatMap((s) => s.ledgerIds));
  if (phase === "result") { for (let i = 1; i <= 13; i++) completedIds.add(i); }

  async function runCheck() {
    setPhase("loading");
    setErrMsg("");
    const system = `You are a senior UK international student admissions & UKVI Student visa compliance officer working for an education consultancy called YCC (Your Certified Consultant). You assess a student's submitted profile against standard UK Higher Education admission norms and UK Student visa (formerly Tier 4) requirements. Be realistic and specific, not generic. Be concise — every "notes" field must be ONE short sentence (under 18 words).

Return ONLY valid JSON, no markdown fences, no prose outside the JSON, matching EXACTLY this schema:
{
 "criteria": [
   {"id": 1, "title": "Name & Contact Details", "status": "Eligible|Conditional|Not Eligible", "notes": "short sentence"},
   {"id": 2, "title": "Student Country", "status": "...", "notes": "..."},
   {"id": 3, "title": "Study Level (Result, Subject, Medium)", "status": "...", "notes": "..."},
   {"id": 4, "title": "Intended UK Institutes", "status": "...", "notes": "..."},
   {"id": 5, "title": "English Level", "status": "...", "notes": "..."},
   {"id": 6, "title": "Recommendation", "status": "...", "notes": "..."},
   {"id": 7, "title": "CV / SOP", "status": "...", "notes": "..."},
   {"id": 8, "title": "Intended Course Level", "status": "...", "notes": "..."},
   {"id": 9, "title": "MRes / DBA Special Criteria", "status": "...", "notes": "..."},
   {"id": 10, "title": "Financial Readiness", "status": "...", "notes": "..."},
   {"id": 11, "title": "Intake", "status": "...", "notes": "..."}
 ],
 "overallReadiness": "Ready|Conditional|Not Ready",
 "readinessScore": 0,
 "recommendedInstitutes": [{"institute": "name or tier e.g. Russell Group / Post-92", "course": "course level & field", "intake": "month year", "likelihood": "High|Medium|Low", "reason": "short sentence"}],
 "finalOutcome": "One short paragraph, must mention the student's name, and state plainly which institute(s)/intake they are ready for final admission submission to, or what is missing if not ready.",
 "visaEligibility": {
   "overallStatus": "Likely Eligible|Conditional|At Risk",
   "checklist": [
     {"item": "CAS (Confirmation of Acceptance for Studies)", "status": "Met|Pending|Not Met", "note": "short sentence"},
     {"item": "Maintenance Funds (28-day rule)", "status": "...", "note": "..."},
     {"item": "English Language (SELT / UKVI-approved)", "status": "...", "note": "..."},
     {"item": "Academic Progression", "status": "...", "note": "..."},
     {"item": "ATAS Certificate (if applicable)", "status": "...", "note": "..."},
     {"item": "Genuine Student / Credibility Interview", "status": "...", "note": "..."},
     {"item": "TB Test Certificate (if applicable)", "status": "...", "note": "..."},
     {"item": "Immigration History / Prior Refusals", "status": "...", "note": "..."}
   ]
 },
 "riskFlags": ["short flag", "short flag"]
}`;

    const user = `Assess this student profile:\n${JSON.stringify(data, null, 2)}`;

    try {
      const response = await fetch("/.netlify/functions/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system, messages: [{ role: "user", content: user }] }),
      });
      const json = await response.json();
      const text = (json.content || [])
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .replace(/```json|```/g, "")
        .trim();
      const parsed = JSON.parse(text);
      setResult(parsed);
      setPhase("result");
    } catch (e) {
      setErrMsg("Could not complete the compliance check. Please try again.");
      setPhase("error");
    }
  }

  function reset() {
    setData(empty);
    setStep(0);
    setResult(null);
    setPhase("form");
  }

  const s = STEPS[step];

  return (
    <div className="ycc-body" style={{ background: C.paper, minHeight: "600px", padding: "0" }}>
      {FONTS}
      <div className="max-w-6xl mx-auto" style={{ padding: "28px 20px 60px" }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <div>
            <div className="ycc-mono text-xs tracking-widest" style={{ color: C.goldDeep, letterSpacing: "0.18em" }}>YCC · YOUR CERTIFIED CONSULTANT</div>
            <h1 className="ycc-display" style={{ color: C.navy, fontSize: "28px", fontWeight: 700, marginTop: "2px" }}>
              Admission Compliance Ledger
            </h1>
            <div className="ycc-body text-sm" style={{ color: C.inkSoft }}>Your career, your guidance — case-by-case eligibility & visa readiness</div>
          </div>
          {phase === "result" && (
            <button onClick={reset} className="ycc-body ycc-btn-press flex items-center gap-2" style={{ padding: "9px 16px", borderRadius: "6px", background: C.navy, color: "#fff", fontSize: "13.5px", fontWeight: 600, border: "none", cursor: "pointer" }}>
              <RotateCcw size={15} /> New Case File
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
          {/* Ledger rail */}
          <div className="hidden lg:block" style={{ background: C.navy, borderRadius: "10px", padding: "22px 18px", height: "fit-content", position: "sticky", top: "20px" }}>
            <div className="ycc-mono text-xs mb-4" style={{ color: C.gold, letterSpacing: "0.12em" }}>13-POINT LEDGER</div>
            {LEDGER.map((label, i) => {
              const id = i + 1;
              const done = completedIds.has(id);
              const isOutput = id >= 12;
              return (
                <div key={id} className="ycc-rail-item flex items-start gap-3 mb-3">
                  <div style={{
                    width: "22px", height: "22px", borderRadius: "50%", flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    background: done ? C.gold : "rgba(255,255,255,0.08)",
                    border: `1px solid ${done ? C.gold : "rgba(255,255,255,0.25)"}`,
                  }}>
                    {done ? <Check size={13} color={C.navyDeep} strokeWidth={3} /> : <span className="ycc-mono" style={{ fontSize: "10px", color: "rgba(255,255,255,0.55)" }}>{String(id).padStart(2, "0")}</span>}
                  </div>
                  <div className="ycc-body" style={{ fontSize: "12.5px", color: done ? "#fff" : "rgba(255,255,255,0.5)", fontStyle: isOutput ? "italic" : "normal", lineHeight: 1.3, marginTop: "2px" }}>
                    {label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Main panel */}
          <div style={{ background: "#FFFDF8", border: `1px solid ${C.line}`, borderRadius: "10px", padding: "30px", minHeight: "480px" }}>
            {phase === "form" && (
              <>
                <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
                  <h2 className="ycc-display" style={{ color: C.teal, fontSize: "20px", fontWeight: 600 }}>{s.title}</h2>
                  <span className="ycc-mono text-xs" style={{ color: C.inkSoft }}>Step {step + 1} of {STEPS.length}</span>
                </div>

                {step === 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <Field label="Full Name" required><TextInput value={data.name} onChange={set("name")} placeholder="As on passport" /></Field>
                    <Field label="Country" required><TextInput value={data.country} onChange={set("country")} placeholder="e.g. Bangladesh" /></Field>
                    <Field label="Email"><TextInput type="email" value={data.email} onChange={set("email")} /></Field>
                    <Field label="Phone"><TextInput value={data.phone} onChange={set("phone")} /></Field>
                    <div className="md:col-span-2">
                      <Field label="Current Address"><TextArea value={data.address} onChange={set("address")} /></Field>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <Field label="Prior Qualification" required><TextInput value={data.priorQualification} onChange={set("priorQualification")} placeholder="e.g. HSC, Bachelor's" /></Field>
                    <Field label="Result / Grade" required><TextInput value={data.result} onChange={set("result")} placeholder="e.g. CGPA 3.4/4, 2:1" /></Field>
                    <div className="md:col-span-2">
                      <Field label="Subject / Academic Background" required><TextInput value={data.subjectBackground} onChange={set("subjectBackground")} placeholder="e.g. Business Studies" /></Field>
                    </div>
                    <Field label="Medium of Study" required>
                      <Pills options={["English", "Bengali", "Other"]} value={data.mediumOfStudy} onChange={(v) => setData((d) => ({ ...d, mediumOfStudy: v }))} />
                    </Field>
                  </div>
                )}

                {step === 2 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <div className="md:col-span-2">
                      <Field label="Intended UK Institutes" required hint="Comma-separate multiple institutes"><TextArea value={data.targetInstitutes} onChange={set("targetInstitutes")} placeholder="e.g. University of Hertfordshire, Anglia Ruskin University" /></Field>
                    </div>
                    <Field label="Intended Course Level" required>
                      <Pills options={["Foundation", "Bachelor", "Master"]} value={data.courseLevel} onChange={(v) => setData((d) => ({ ...d, courseLevel: v }))} />
                    </Field>
                    <Field label="MRes / DBA Special Category">
                      <Pills options={["None", "MRes", "DBA"]} value={data.specialCategory} onChange={(v) => setData((d) => ({ ...d, specialCategory: v }))} />
                    </Field>
                    {data.specialCategory !== "None" && (
                      <div className="md:col-span-2">
                        <Field label="Special Criteria Notes" hint="Research proposal status, publications, professional experience, etc."><TextArea value={data.specialCategoryNotes} onChange={set("specialCategoryNotes")} /></Field>
                      </div>
                    )}
                  </div>
                )}

                {step === 3 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <Field label="English Test Type" required>
                      <Select value={data.englishTest} onChange={set("englishTest")}>
                        <option>IELTS</option><option>IELTS UKVI</option><option>PTE Academic</option><option>Duolingo</option><option>TOEFL</option><option>Institution-assessed / Waiver</option>
                      </Select>
                    </Field>
                    <Field label="Overall Score"><TextInput value={data.englishScore} onChange={set("englishScore")} placeholder="e.g. 6.5" /></Field>
                    <div className="md:col-span-2">
                      <Field label="Waiver / Exemption Basis (if applicable)" hint="e.g. prior study in English-medium institution"><TextArea value={data.englishWaiver} onChange={set("englishWaiver")} /></Field>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <div className="md:col-span-2">
                      <Field label="Recommendation / Reference" hint="Referee name, role, relationship, and strength of reference"><TextArea value={data.recommendation} onChange={set("recommendation")} /></Field>
                    </div>
                    <Field label="CV Status">
                      <Pills options={["Ready", "Draft", "Missing"]} value={data.cvStatus} onChange={(v) => setData((d) => ({ ...d, cvStatus: v }))} />
                    </Field>
                    <Field label="SOP Status">
                      <Pills options={["Ready", "Draft", "Missing"]} value={data.sopStatus} onChange={(v) => setData((d) => ({ ...d, sopStatus: v }))} />
                    </Field>
                    <div className="md:col-span-2">
                      <Field label="Notes"><TextArea value={data.docNotes} onChange={set("docNotes")} placeholder="Gaps in study, employment gaps, career objective alignment, etc." /></Field>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <Field label="Funds Available" required><TextInput value={data.fundsAvailable} onChange={set("fundsAvailable")} placeholder="e.g. £18,000 (28-days seasoned)" /></Field>
                    <Field label="Sponsor Type">
                      <Select value={data.sponsorType} onChange={set("sponsorType")}>
                        <option>Self / Parents</option><option>Bank Loan</option><option>Scholarship</option><option>Employer Sponsorship</option><option>Government Sponsorship</option>
                      </Select>
                    </Field>
                    <Field label="Evidence Ready?">
                      <Pills options={["Yes", "Partial", "No"]} value={data.evidenceReady} onChange={(v) => setData((d) => ({ ...d, evidenceReady: v }))} />
                    </Field>
                    <div />
                    <Field label="Intake Month" required>
                      <Select value={data.intakeMonth} onChange={set("intakeMonth")}>
                        <option>January</option><option>February</option><option>May</option><option>September</option><option>October</option>
                      </Select>
                    </Field>
                    <Field label="Intake Year" required>
                      <Select value={data.intakeYear} onChange={set("intakeYear")}>
                        <option>2026</option><option>2027</option><option>2028</option>
                      </Select>
                    </Field>
                  </div>
                )}

                {step === 6 && (
                  <div>
                    <p className="ycc-body text-sm mb-5" style={{ color: C.inkSoft }}>Review the case file before running the compliance and visa readiness check.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                      {[
                        ["Name", data.name], ["Country", data.country], ["Prior Qualification", `${data.priorQualification} — ${data.result}`],
                        ["Subject / Medium", `${data.subjectBackground} (${data.mediumOfStudy})`], ["Institutes", data.targetInstitutes],
                        ["Course Level", data.courseLevel], ["Special Category", data.specialCategory],
                        ["English", `${data.englishTest} ${data.englishScore}`], ["CV / SOP", `${data.cvStatus} / ${data.sopStatus}`],
                        ["Funds", data.fundsAvailable], ["Intake", `${data.intakeMonth} ${data.intakeYear}`],
                      ].map(([k, v]) => (
                        <div key={k} style={{ borderBottom: `1px dashed ${C.line}`, padding: "6px 0" }}>
                          <div className="ycc-mono" style={{ fontSize: "10.5px", color: C.goldDeep, letterSpacing: "0.06em" }}>{k.toUpperCase()}</div>
                          <div className="ycc-body" style={{ fontSize: "13.5px", color: C.ink }}>{v || "—"}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Nav */}
                <div className="flex items-center justify-between mt-8 pt-5" style={{ borderTop: `1px solid ${C.line}` }}>
                  <button disabled={step === 0} onClick={() => setStep((v) => Math.max(0, v - 1))} className="ycc-body ycc-btn-press flex items-center gap-1"
                    style={{ padding: "9px 14px", borderRadius: "6px", border: `1.5px solid ${C.line}`, background: "transparent", color: step === 0 ? C.line : C.navy, fontWeight: 600, fontSize: "13.5px", cursor: step === 0 ? "default" : "pointer" }}>
                    <ChevronLeft size={15} /> Back
                  </button>
                  {step < STEPS.length - 1 ? (
                    <button onClick={() => setStep((v) => Math.min(STEPS.length - 1, v + 1))} className="ycc-body ycc-btn-press flex items-center gap-1"
                      style={{ padding: "9px 18px", borderRadius: "6px", border: "none", background: C.teal, color: "#fff", fontWeight: 600, fontSize: "13.5px", cursor: "pointer" }}>
                      Next <ChevronRight size={15} />
                    </button>
                  ) : (
                    <button onClick={runCheck} className="ycc-body ycc-btn-press flex items-center gap-2"
                      style={{ padding: "10px 20px", borderRadius: "6px", border: "none", background: C.gold, color: C.navyDeep, fontWeight: 700, fontSize: "13.5px", cursor: "pointer" }}>
                      <Stamp size={16} /> Run Compliance Check
                    </button>
                  )}
                </div>
              </>
            )}

            {phase === "loading" && (
              <div className="flex flex-col items-center justify-center" style={{ height: "400px" }}>
                <Loader2 size={30} className="animate-spin" style={{ color: C.teal }} />
                <div className="ycc-body mt-4" style={{ color: C.inkSoft, fontSize: "14px" }}>Assessing case file against UK admission & UKVI criteria…</div>
              </div>
            )}

            {phase === "error" && (
              <div className="flex flex-col items-center justify-center" style={{ height: "360px" }}>
                <AlertTriangle size={28} style={{ color: C.red }} />
                <div className="ycc-body mt-3" style={{ color: C.ink }}>{errMsg}</div>
                <button onClick={runCheck} className="ycc-body ycc-btn-press mt-4" style={{ padding: "9px 18px", borderRadius: "6px", border: "none", background: C.teal, color: "#fff", fontWeight: 600, cursor: "pointer" }}>Retry</button>
              </div>
            )}

            {phase === "result" && result && (
              <div>
                {/* Verdict stamp */}
                <div className="flex items-start justify-between flex-wrap gap-4 mb-7">
                  <div>
                    <div className="ycc-mono text-xs" style={{ color: C.goldDeep, letterSpacing: "0.12em" }}>CASE FILE — {data.name?.toUpperCase() || "STUDENT"}</div>
                    <h2 className="ycc-display" style={{ color: C.navy, fontSize: "22px", fontWeight: 700 }}>Final Outcome</h2>
                  </div>
                  <div className="ycc-stamp" style={{
                    border: `3px solid ${statusColor(result.overallReadiness)}`, borderRadius: "8px", padding: "8px 18px",
                    transform: "rotate(-8deg)", color: statusColor(result.overallReadiness),
                  }}>
                    <div className="ycc-display" style={{ fontWeight: 700, fontSize: "16px", letterSpacing: "0.06em" }}>{(result.overallReadiness || "").toUpperCase()}</div>
                    <div className="ycc-mono text-center" style={{ fontSize: "11px" }}>{result.readinessScore ?? "—"}/100</div>
                  </div>
                </div>

                <p className="ycc-body" style={{ fontSize: "14.5px", color: C.ink, background: C.paperDark, padding: "14px 16px", borderRadius: "8px", lineHeight: 1.6, marginBottom: "26px" }}>
                  {result.finalOutcome}
                </p>

                {/* Criteria checklist */}
                <div className="ycc-mono text-xs mb-3" style={{ color: C.goldDeep, letterSpacing: "0.1em" }}>01–11 · COMPLIANCE CRITERIA</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
                  {(result.criteria || []).map((c) => (
                    <div key={c.id} style={{ border: `1px solid ${C.line}`, borderRadius: "7px", padding: "11px 13px", background: "#FFFDF8" }}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="ycc-body" style={{ fontSize: "13px", fontWeight: 600, color: C.navy }}>{String(c.id).padStart(2, "0")}. {c.title}</span>
                        <StatusChip status={c.status} />
                      </div>
                      <div className="ycc-body" style={{ fontSize: "12.5px", color: C.inkSoft }}>{c.notes}</div>
                    </div>
                  ))}
                </div>

                {/* Recommended institutes */}
                {result.recommendedInstitutes?.length > 0 && (
                  <>
                    <div className="ycc-mono text-xs mb-3" style={{ color: C.goldDeep, letterSpacing: "0.1em" }}>RECOMMENDED INSTITUTES / INTAKES</div>
                    <div className="mb-8">
                      {result.recommendedInstitutes.map((r, i) => (
                        <div key={i} className="flex items-center justify-between flex-wrap gap-2" style={{ padding: "10px 4px", borderBottom: `1px dashed ${C.line}` }}>
                          <div>
                            <span className="ycc-body" style={{ fontWeight: 600, color: C.ink, fontSize: "13.5px" }}>{r.institute}</span>
                            <span className="ycc-body" style={{ color: C.inkSoft, fontSize: "12.5px" }}> — {r.course} · {r.intake}</span>
                          </div>
                          <StatusChip status={r.likelihood} />
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Visa checklist */}
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck size={16} style={{ color: C.teal }} />
                  <div className="ycc-mono text-xs" style={{ color: C.goldDeep, letterSpacing: "0.1em" }}>13 · VISA ELIGIBILITY CHECKLIST</div>
                  <StatusChip status={result.visaEligibility?.overallStatus} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
                  {(result.visaEligibility?.checklist || []).map((v, i) => (
                    <div key={i} style={{ border: `1px solid ${C.line}`, borderRadius: "7px", padding: "11px 13px", background: "#FFFDF8" }}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="ycc-body" style={{ fontSize: "12.5px", fontWeight: 600, color: C.navy }}>{v.item}</span>
                        <StatusChip status={v.status} />
                      </div>
                      <div className="ycc-body" style={{ fontSize: "12px", color: C.inkSoft }}>{v.note}</div>
                    </div>
                  ))}
                </div>

                {/* Risk flags */}
                {result.riskFlags?.length > 0 && (
                  <div style={{ background: "#A63A3A0F", border: `1px solid ${C.red}55`, borderRadius: "8px", padding: "12px 16px" }}>
                    <div className="flex items-center gap-2 mb-2">
                      <FileWarning size={15} style={{ color: C.red }} />
                      <span className="ycc-body" style={{ fontWeight: 700, fontSize: "13px", color: C.red }}>Risk Flags</span>
                    </div>
                    <ul className="ycc-body" style={{ fontSize: "12.5px", color: C.ink, paddingLeft: "18px" }}>
                      {result.riskFlags.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

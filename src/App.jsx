import { useState, useRef } from "react";

const FIELDS = ["employeeName", "date", "workHours", "regularOT", "fridayOT", "holidayOT"];
const FIELD_LABELS = {
  employeeName: "Employee Name",
  date: "Date",
  workHours: "Work Hours",
  regularOT: "Regular OT",
  fridayOT: "Friday OT",
  holidayOT: "Holiday OT",
};
const FIELD_HINTS = {
  employeeName: 'e.g. "Ahmad Ali"',
  date: 'e.g. "15 April 2026"',
  workHours: 'e.g. "8 hours"',
  regularOT: 'e.g. "2 hours" or "none"',
  fridayOT: 'e.g. "3 hours" or "none"',
  holidayOT: 'e.g. "4 hours" or "none"',
};

const parseHours = (text) => {
  if (!text || text.toLowerCase().includes("none") || text.toLowerCase().includes("zero")) return 0;
  const match = text.match(/(\d+(\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
};

const parseName = (text) => text.trim().replace(/^(my name is|name is|i am|for)\s+/i, "").trim();

const parseDate = (text) => {
  try {
    const d = new Date(text);
    if (!isNaN(d)) return d.toLocaleDateString("en-GB");
  } catch {}
  return text.trim();
};

export default function App() {
  const [entries, setEntries] = useState([]);
  const [currentField, setCurrentField] = useState(0);
  const [currentEntry, setCurrentEntry] = useState({});
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("idle");
  const [phase, setPhase] = useState("form");
  const recognitionRef = useRef(null);

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported. Please use Chrome.");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
 
    rec.onstart = () => { setRecording(true); setStatus("recording"); setTranscript(""); };
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      setStatus("processing");
      processField(FIELDS[currentField], text);
    };
    rec.onerror = () => { setRecording(false); setStatus("idle"); };
    rec.onend = () => { setRecording(false); };
    rec.start();
  };

  const stopRecording = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setRecording(false);
  };

  const processField = (field, text) => {
    let value;
    if (field === "employeeName") value = parseName(text);
    else if (field === "date") value = parseDate(text);
    else value = parseHours(text);

    const updated = { ...currentEntry, [field]: value };
    setCurrentEntry(updated);

    setTimeout(() => {
      setStatus("idle");
      setTranscript("");
      if (currentField < FIELDS.length - 1) {
        setCurrentField(currentField + 1);
      } else {
        setEntries([...entries, updated]);
        setCurrentEntry({});
        setCurrentField(0);
        setPhase("list");
      }
    }, 800);
  };

  const handleManualInput = (value) => {
    processField(FIELDS[currentField], value);
  };

  const addAnother = () => {
    setPhase("form");
    setCurrentField(0);
    setCurrentEntry({});
    setTranscript("");
    setStatus("idle");
  };

  const deleteEntry = (i) => setEntries(entries.filter((_, idx) => idx !== i));

  const exportExcel = () => {
    const headers = ["Employee Name", "Date", "Work Hours", "Regular OT", "Friday OT", "Holiday OT"];
    const rows = entries.map(e => [
      e.employeeName || "",
      e.date || "",
      e.workHours || 0,
      e.regularOT || 0,
      e.fridayOT || 0,
      e.holidayOT || 0,
    ]);
    const bom = "\uFEFF";
    const csv = bom + [headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Timesheet_${new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const field = FIELDS[currentField];
  const progress = ((currentField) / FIELDS.length) * 100;

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0f172a 0%, #1e293b 60%, #0f2744 100%)",
      fontFamily: "'Segoe UI', sans-serif",
      color: "#f1f5f9",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "0 0 80px 0",
    }}>
      <div style={{
        width: "100%",
        background: "linear-gradient(90deg, #1d4ed8, #2563eb)",
        padding: "18px 20px 14px",
        textAlign: "center",
        boxShadow: "0 4px 20px #1d4ed840",
      }}>
        <div style={{ fontSize: 11, letterSpacing: 3, color: "#93c5fd", textTransform: "uppercase", marginBottom: 4 }}>Voice Timesheet</div>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.5 }}>🎙️ Attendance Logger</div>
        <div style={{ fontSize: 12, color: "#bfdbfe", marginTop: 2 }}>{entries.length} entries recorded</div>
      </div>

      {phase === "form" && (
        <div style={{ width: "100%", maxWidth: 480, padding: "0 16px" }}>
          <div style={{ margin: "20px 0 8px", display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}>
            <span>Field {currentField + 1} of {FIELDS.length}</span>
            <span>{FIELD_LABELS[field]}</span>
          </div>
          <div style={{ height: 5, background: "#1e3a5f", borderRadius: 10, marginBottom: 24 }}>
            <div style={{ height: "100%", width: `${progress + (100/FIELDS.length)}%`, background: "linear-gradient(90deg,#3b82f6,#60a5fa)", borderRadius: 10, transition: "width 0.4s" }} />
          </div>
          <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 28 }}>
            {FIELDS.map((f, i) => (
              <div key={f} style={{
                width: i === currentField ? 28 : 10,
                height: 10,
                borderRadius: 10,
                background: i < currentField ? "#22c55e" : i === currentField ? "#3b82f6" : "#1e3a5f",
                transition: "all 0.3s",
              }} />
            ))}
          </div>
          <div style={{
            background: "linear-gradient(135deg, #1e3a5f22, #1e293b)",
            border: "1.5px solid #2563eb44",
            borderRadius: 20,
            padding: "28px 22px",
            boxShadow: "0 8px 32px #00000050",
            marginBottom: 20,
          }}>
            <div style={{ fontSize: 13, color: "#93c5fd", marginBottom: 6, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>
              Speak or type:
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>{FIELD_LABELS[field]}</div>
            <div style={{ fontSize: 13, color: "#64748b" }}>{FIELD_HINTS[field]}</div>
            {transcript && (
              <div style={{
                marginTop: 18,
                background: "#0f2744",
                borderRadius: 10,
                padding: "10px 14px",
                fontSize: 15,
                color: "#60a5fa",
                border: "1px solid #2563eb55",
              }}>
                🗣️ "{transcript}"
              </div>
            )}
            {status === "processing" && (
              <div style={{ marginTop: 14, color: "#22c55e", fontSize: 13 }}>✅ Saved! Moving to next field...</div>
            )}
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <button
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              style={{
                width: 90, height: 90, borderRadius: "50%",
                background: recording
                  ? "linear-gradient(135deg, #dc2626, #ef4444)"
                  : "linear-gradient(135deg, #1d4ed8, #3b82f6)",
                border: "none", cursor: "pointer",
                fontSize: 36,
                boxShadow: recording ? "0 0 0 8px #ef444440, 0 4px 20px #ef444480" : "0 4px 20px #3b82f660",
                transform: recording ? "scale(1.08)" : "scale(1)",
                transition: "all 0.15s",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              {recording ? "⏹" : "🎙️"}
            </button>
          </div>
          <div style={{ textAlign: "center", fontSize: 12, color: "#475569", marginBottom: 20 }}>
            {recording ? "🔴 Listening... release to stop" : "Hold to speak"}
          </div>
          <ManualInput field={field} onSubmit={handleManualInput} />
        </div>
      )}

      {phase === "list" && (
        <div style={{ width: "100%", maxWidth: 480, padding: "20px 16px 0" }}>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>📋 Recorded Entries</div>
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>Review before exporting</div>
          {entries.map((e, i) => (
            <div key={i} style={{
              background: "#1e293b",
              border: "1px solid #2563eb33",
              borderRadius: 14,
              padding: "14px 16px",
              marginBottom: 12,
              position: "relative",
            }}>
              <button onClick={() => deleteEntry(i)} style={{
                position: "absolute", top: 10, right: 12,
                background: "none", border: "none", color: "#ef4444", fontSize: 18, cursor: "pointer",
              }}>✕</button>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, color: "#60a5fa" }}>{e.employeeName || "—"}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 12px", fontSize: 13, color: "#94a3b8" }}>
                <span>📅 {e.date || "—"}</span>
                <span>⏱ {e.workHours}h work</span>
                <span>🕐 Reg OT: {e.regularOT}h</span>
                <span>📆 Fri OT: {e.fridayOT}h</span>
                <span>🎉 Hol OT: {e.holidayOT}h</span>
              </div>
            </div>
          ))}
          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <button onClick={addAnother} style={{
              flex: 1, padding: "14px 0", borderRadius: 12,
              background: "#1e3a5f", border: "1.5px solid #2563eb55",
              color: "#60a5fa", fontWeight: 700, fontSize: 15, cursor: "pointer",
            }}>+ Add Another</button>
            <button onClick={exportExcel} style={{
              flex: 1, padding: "14px 0", borderRadius: 12,
              background: "linear-gradient(135deg,#16a34a,#22c55e)",
              border: "none", color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer",
              boxShadow: "0 4px 16px #16a34a60",
            }}>📥 Export Excel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ManualInput({ field, onSubmit }) {
  const [val, setVal] = useState("");
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
      <input
        value={val}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && val.trim()) { onSubmit(val); setVal(""); } }}
        placeholder={`Type ${FIELD_LABELS[field]}...`}
        style={{
          flex: 1, padding: "12px 14px", borderRadius: 10,
          background: "#0f172a", border: "1.5px solid #2563eb44",
          color: "#f1f5f9", fontSize: 14, outline: "none",
        }}
      />
      <button
        onClick={() => { if (val.trim()) { onSubmit(val); setVal(""); } }}
        style={{
          padding: "12px 16px", borderRadius: 10,
          background: "#2563eb", border: "none",
          color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer",
        }}
      >→</button>
    </div>
  );
}
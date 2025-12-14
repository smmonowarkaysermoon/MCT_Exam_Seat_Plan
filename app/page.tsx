"use client";

import { useMemo, useState } from "react";
import { ROOMS } from "@/lib/rooms";
import { parseWorkbook, suggestColumns, toStudents } from "@/lib/parse";
import { generateSeatPlans, type Course, type ThreeSubjectMode } from "@/lib/seatplan";
import { Mapper } from "@/components/Mapper";

type UploadItem = {
  file: File;
  subject: string;
  headers: string[];
  idCol: string;
  nameCol: string;
  rows: Record<string, any>[];
  studentsCount: number;
};

export default function Page() {
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState<string>("Morning");
  const [mode3, setMode3] = useState<ThreeSubjectMode>("split-rooms");

  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [busy, setBusy] = useState(false);

  const [roomPlans, setRoomPlans] = useState<any[] | null>(null);
  const [unseated, setUnseated] = useState<Record<string, any[]> | null>(null);

  const totalStudents = useMemo(() => uploads.reduce((s, u) => s + u.studentsCount, 0), [uploads]);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    try {
      const next: UploadItem[] = [];
      for (const file of Array.from(files)) {
        const parsed = await parseWorkbook(file);
        const sug = suggestColumns(parsed.headers);
        const idCol = sug.idCol ?? "";
        const nameCol = sug.nameCol ?? "";
        const students = (idCol && nameCol) ? toStudents(parsed.rows, idCol, nameCol) : [];
        next.push({
          file,
          subject: parsed.suggestedSubject,
          headers: parsed.headers,
          idCol,
          nameCol,
          rows: parsed.rows,
          studentsCount: students.length,
        });
      }
      setUploads(prev => [...prev, ...next].slice(0, 3)); // v1 supports up to 3
    } finally {
      setBusy(false);
    }
  }

  function updateUpload(idx: number, patch: Partial<UploadItem>) {
    setUploads(prev => prev.map((u, i) => i === idx ? { ...u, ...patch } : u));
  }

  function removeUpload(idx: number) {
    setUploads(prev => prev.filter((_, i) => i !== idx));
  }

  function generate() {
    const courses: Course[] = uploads.map(u => {
      if (!u.idCol || !u.nameCol) return { subject: u.subject, students: [] };
      const students = toStudents(u.rows, u.idCol, u.nameCol);
      return { subject: u.subject.trim() || "Subject", students };
    }).filter(c => c.students.length > 0);

    const result = generateSeatPlans({
      rooms: ROOMS,
      date,
      slot,
      courses,
      threeSubjectMode: mode3,
    });

    setRoomPlans(result.roomPlans);
    setUnseated(result.unseated);
    // Scroll to preview
    setTimeout(() => document.getElementById("preview")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function printNow() {
    window.print();
  }

  return (
    <div className="container">
      <div className="card no-print">
        <h1 style={{ marginTop: 0 }}>Exam Seat Plan Generator</h1>
        <p style={{ marginTop: 4 }}>
          Upload up to <b>3</b> attendance sheets (one per subject). The app extracts <b>ID</b> + <b>Name</b>, then fills rooms using your fixed layouts.
        </p>

        <div className="row" style={{ alignItems: "center" }}>
          <label className="pill">
            <span><b>Date</b></span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label className="pill">
            <span><b>Slot</b></span>
            <select value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
            </select>
          </label>

          <label className="pill" title="How to handle 3 subjects in one slot">
            <span><b>3-subject mode</b></span>
            <select value={mode3} onChange={(e) => setMode3(e.target.value as any)}>
              <option value="split-rooms">Split rooms (recommended)</option>
              <option value="cycle-columns">Cycle columns (A,B,C)</option>
            </select>
          </label>
        </div>

        <hr />

        <div className="row" style={{ alignItems: "center" }}>
          <input
            type="file"
            multiple
            accept=".xlsx,.xls,.csv"
            onChange={(e) => handleFiles(e.target.files)}
            disabled={busy || uploads.length >= 3}
          />
          <span className="pill"><b>Rooms loaded:</b> {ROOMS.map(r => r.id).join(", ")}</span>
          <span className="pill"><b>Total students (detected):</b> {totalStudents}</span>
        </div>

        {uploads.length === 0 && (
          <p><small className="muted">Tip: If your sheet headers are unusual, you can map ID/Name columns after upload.</small></p>
        )}

        <div className="grid" style={{ marginTop: 12 }}>
          {uploads.map((u, idx) => (
            <div key={idx} className="card" style={{ borderRadius: 14, borderStyle: "dashed" }}>
              <div className="row" style={{ alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div><b>File:</b> {u.file.name}</div>
                  <div style={{ marginTop: 6 }}>
                    <label className="pill">
                      <span><b>Subject/Course</b></span>
                      <input
                        type="text"
                        value={u.subject}
                        onChange={(e) => updateUpload(idx, { subject: e.target.value })}
                        style={{ minWidth: 240 }}
                      />
                    </label>
                    <span className="pill"><b>Rows:</b> {u.rows.length}</span>
                  </div>
                </div>
                <button className="secondary" onClick={() => removeUpload(idx)}>Remove</button>
              </div>

              <div style={{ marginTop: 10 }}>
                <Mapper
                  headers={u.headers}
                  idCol={u.idCol}
                  nameCol={u.nameCol}
                  onChange={(next) => {
                    const students = (next.idCol && next.nameCol) ? toStudents(u.rows, next.idCol, next.nameCol) : [];
                    updateUpload(idx, { ...next, studentsCount: students.length });
                  }}
                />
                <p style={{ margin: "8px 0 0" }}>
                  <small className="muted">
                    Detected students: <b>{u.studentsCount}</b>. (Select correct ID/Name columns if this is 0 or wrong.)
                  </small>
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="row" style={{ marginTop: 14 }}>
          <button onClick={generate} disabled={uploads.length === 0 || busy}>Generate seat plan</button>
          <button className="secondary" onClick={() => { setRoomPlans(null); setUnseated(null); }} disabled={!roomPlans}>Clear preview</button>
        </div>

        <p style={{ marginBottom: 0 }}>
          <small className="muted">
            After generating, press <span className="kbd">Ctrl</span>+<span className="kbd">P</span> or click “Print / Save PDF”.
          </small>
        </p>
      </div>

      <div id="preview" style={{ marginTop: 16 }}>
        {roomPlans && roomPlans.length > 0 && (
          <div className="no-print" style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
            <button onClick={printNow}>Print / Save PDF</button>
            <span className="pill"><b>Rooms used:</b> {roomPlans.length}</span>
          </div>
        )}

        {roomPlans && roomPlans.length === 0 && (
          <div className="card">
            <b>No seats generated.</b>
            <div><small className="muted">Check your ID/Name column mapping.</small></div>
          </div>
        )}

        {roomPlans?.map((rp: any, i: number) => (
          <div key={i} className="card print-page" style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h2 style={{ margin: 0 }}>{rp.roomLabel}</h2>
                <div><b>Date:</b> {rp.date} {rp.slot ? `(${rp.slot})` : ""}</div>
                <div><b>Subjects:</b> {rp.subjects.join(" | ")}</div>
              </div>
              <div>
                <div className="pill"><b>Counts:</b>&nbsp;
                  {Object.entries(rp.countsBySubject).map(([s, c]: any) => (
                    <span key={s} style={{ marginRight: 10 }}>{s}: <b>{c}</b></span>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ overflowX: "auto", marginTop: 12 }}>
              <table className="table">
                <thead>
                  <tr>
                    {rp.columns.map((c: any) => (
                      <th key={c.label}>{c.label} <small className="muted">({c.capacity})</small></th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: Math.max(...rp.columns.map((c: any) => c.capacity)) }).map((_, r) => (
                    <tr key={r}>
                      {rp.columns.map((c: any) => (
                        <td key={c.label + "-" + r} style={{ minWidth: 170 }}>
                          {c.cells[r]?.value ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

        {unseated && Object.values(unseated).some((arr: any) => (arr?.length ?? 0) > 0) && (
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Unseated students (not enough capacity)</h3>
            {Object.entries(unseated).map(([subj, arr]: any) => (
              (arr?.length ?? 0) > 0 ? (
                <div key={subj} style={{ marginBottom: 12 }}>
                  <b>{subj}</b> — {arr.length}
                  <div style={{ overflowX: "auto", marginTop: 6 }}>
                    <table className="table">
                      <thead><tr><th>ID</th><th>Name</th></tr></thead>
                      <tbody>
                        {arr.slice(0, 50).map((s: any, idx: number) => (
                          <tr key={idx}><td>{s.id}</td><td>{s.name}</td></tr>
                        ))}
                      </tbody>
                    </table>
                    {arr.length > 50 && <small className="muted">Showing first 50…</small>}
                  </div>
                </div>
              ) : null
            ))}
          </div>
        )}
      </div>

      <div className="card no-print" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>How to deploy for free (Vercel)</h3>
        <ol style={{ marginTop: 6 }}>
          <li>Download this project ZIP and unzip.</li>
          <li>Create a GitHub repository and upload the folder.</li>
          <li>Go to Vercel → “New Project” → import your repo → Deploy.</li>
        </ol>
        <small className="muted">No backend needed. Excel parsing happens in your browser.</small>
      </div>
    </div>
  );
}

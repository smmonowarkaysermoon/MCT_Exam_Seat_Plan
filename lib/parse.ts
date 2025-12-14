import * as XLSX from "xlsx";
import type { Student } from "./seatplan";

export type ParsedSheet = {
  suggestedSubject: string;
  headers: string[];
  rows: Record<string, any>[];
};

const ID_KEYS = ["id", "student id", "studentid", "roll", "roll no", "roll no.", "reg", "reg no", "registration", "registration no", "registration number", "sid"];
const NAME_KEYS = ["name", "student name", "studentname", "full name", "fullname"];

function norm(s: string) {
  return String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function parseWorkbook(file: File): Promise<ParsedSheet> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const data = new Uint8Array(reader.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const wsName = wb.SheetNames[0];
      const ws = wb.Sheets[wsName];
      const json = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });
      const headers = json.length ? Object.keys(json[0]) : [];
      const suggestedSubject = (file.name || "Subject").replace(/\.(xlsx|xls|csv)$/i, "");
      resolve({ suggestedSubject, headers, rows: json });
    };
    reader.readAsArrayBuffer(file);
  });
}

export function suggestColumns(headers: string[]): { idCol?: string; nameCol?: string } {
  const hNorm = headers.map(h => ({ raw: h, n: norm(h) }));

  const idCol = hNorm.find(h => ID_KEYS.includes(h.n))?.raw
    ?? hNorm.find(h => ID_KEYS.some(k => h.n.includes(k)))?.raw;

  const nameCol = hNorm.find(h => NAME_KEYS.includes(h.n))?.raw
    ?? hNorm.find(h => NAME_KEYS.some(k => h.n.includes(k)))?.raw;

  return { idCol, nameCol };
}

export function toStudents(rows: Record<string, any>[], idCol: string, nameCol: string): Student[] {
  return rows.map(r => ({
    id: String(r[idCol] ?? "").trim(),
    name: String(r[nameCol] ?? "").trim(),
  })).filter(s => s.id.length > 0 || s.name.length > 0);
}

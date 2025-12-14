import type { Room } from "./rooms";

export type Student = { id: string; name: string };
export type Course = { subject: string; students: Student[] };

export type SeatCell = {
  colIndex: number;  // 0-based
  rowIndex: number;  // 0-based within column
  value: string;     // "ID - Name (SUBJ)" or empty
  subject?: string;
};

export type RoomPlan = {
  roomId: string;
  roomLabel: string;
  date: string;
  slot?: string;
  subjects: string[];
  columns: {
    label: string;       // "COL1"
    capacity: number;
    cells: SeatCell[];   // length = capacity
  }[];
  countsBySubject: Record<string, number>;
};

function normalizeStudent(s: Student): Student {
  return { id: String(s.id ?? "").trim(), name: String(s.name ?? "").trim() };
}

function studentLabel(st: Student, subject: string) {
  const id = st.id || "";
  const nm = st.name || "";
  return `${id} - ${nm}`.trim() + (subject ? ` (${subject})` : "");
}

function buildEmptyColumns(room: Room) {
  return room.columns.map((cap, idx) => ({
    label: `COL${idx + 1}`,
    capacity: cap,
    cells: Array.from({ length: cap }).map((_, r) => ({
      colIndex: idx,
      rowIndex: r,
      value: "",
    })),
  }));
}

export type ThreeSubjectMode = "split-rooms" | "cycle-columns";

/**
 * Plan seats for 1–3 subjects for a given day/slot.
 *
 * - 1 subject: fill column-wise across all columns.
 * - 2 subjects: odd columns => A, even columns => B (alternate pattern).
 * - 3 subjects:
 *   - split-rooms (default): pack subjects into rooms using the 2-subject rule; overflow goes to next room.
 *   - cycle-columns: columns assigned A,B,C,A,B,C... within each room.
 */
export function generateSeatPlans(args: {
  rooms: Room[];
  date: string;
  slot?: string;
  courses: Course[]; // length 1..3
  threeSubjectMode?: ThreeSubjectMode;
}): { roomPlans: RoomPlan[]; unseated: Record<string, Student[]> } {
  const { rooms, date, slot } = args;
  const courses = args.courses
    .filter(c => c.subject.trim().length > 0)
    .map(c => ({ subject: c.subject.trim(), students: c.students.map(normalizeStudent).filter(s => s.id || s.name) }));

  const unseated: Record<string, Student[]> = {};
  for (const c of courses) unseated[c.subject] = [...c.students];

  const mode: ThreeSubjectMode = args.threeSubjectMode ?? "split-rooms";

  const roomPlans: RoomPlan[] = [];

  if (courses.length === 0) return { roomPlans, unseated };
  if (courses.length > 3) {
    // Keep it simple: only 1..3 supported in v1. Anything extra stays unseated.
    for (const c of courses.slice(3)) unseated[c.subject] = [...c.students];
  }

  const activeCourses = courses.slice(0, 3);

  // Helper to pop next student from a subject
  const takeNext = (subject: string): Student | null => {
    const arr = unseated[subject] ?? [];
    return arr.length ? arr.shift()! : null;
  };

  // Column-wise fill within a set of column indices
  const fillSubjectIntoColumns = (
    cols: ReturnType<typeof buildEmptyColumns>,
    subject: string,
    colIndices: number[],
    counts: Record<string, number>,
  ) => {
    for (const ci of colIndices) {
      const col = cols[ci];
      for (let r = 0; r < col.capacity; r++) {
        if (col.cells[r].value) continue;
        const st = takeNext(subject);
        if (!st) return; // done
        col.cells[r].value = studentLabel(st, subject);
        col.cells[r].subject = subject;
        counts[subject] = (counts[subject] ?? 0) + 1;
      }
    }
  };

  // Subject column assignments
  const oddCols = (n: number) => Array.from({ length: n }, (_, i) => i).filter(i => (i % 2) === 0);
  const evenCols = (n: number) => Array.from({ length: n }, (_, i) => i).filter(i => (i % 2) === 1);

  // Main packing
  for (const room of rooms) {
    const cols = buildEmptyColumns(room);
    const countsBySubject: Record<string, number> = {};
    const n = cols.length;

    if (activeCourses.length === 1) {
      const s = activeCourses[0].subject;
      fillSubjectIntoColumns(cols, s, Array.from({ length: n }, (_, i) => i), countsBySubject);
    } else if (activeCourses.length === 2) {
      const [a, b] = activeCourses.map(c => c.subject);
      fillSubjectIntoColumns(cols, a, oddCols(n), countsBySubject);
      fillSubjectIntoColumns(cols, b, evenCols(n), countsBySubject);
    } else if (activeCourses.length === 3) {
      const [a, b, c] = activeCourses.map(x => x.subject);

      if (mode === "cycle-columns") {
        const groups: Record<string, number[]> = { [a]: [], [b]: [], [c]: [] };
        for (let i = 0; i < n; i++) {
          const which = i % 3;
          if (which === 0) groups[a].push(i);
          else if (which === 1) groups[b].push(i);
          else groups[c].push(i);
        }
        fillSubjectIntoColumns(cols, a, groups[a], countsBySubject);
        fillSubjectIntoColumns(cols, b, groups[b], countsBySubject);
        fillSubjectIntoColumns(cols, c, groups[c], countsBySubject);
      } else {
        // split-rooms: treat as (A,B) paired; C goes to remaining capacity after A,B,
        // but we still keep columns clean by assigning C to the *least used side*.
        // Practical approach:
        // 1) allocate A odd, B even
        // 2) if columns still have empty seats, place C into columns with most empties (prefer last columns).
        fillSubjectIntoColumns(cols, a, oddCols(n), countsBySubject);
        fillSubjectIntoColumns(cols, b, evenCols(n), countsBySubject);

        // Place C into any remaining empty seats, column-wise left-to-right.
        for (let i = 0; i < n; i++) {
          const col = cols[i];
          for (let r = 0; r < col.capacity; r++) {
            if (col.cells[r].value) continue;
            const st = takeNext(c);
            if (!st) break;
            col.cells[r].value = studentLabel(st, c);
            col.cells[r].subject = c;
            countsBySubject[c] = (countsBySubject[c] ?? 0) + 1;
          }
        }
      }
    }

    // If room has any seat filled, keep it in output
    const used = Object.values(countsBySubject).reduce((x, y) => x + y, 0);
    if (used > 0) {
      roomPlans.push({
        roomId: room.id,
        roomLabel: room.label,
        date,
        slot,
        subjects: activeCourses.map(c => c.subject),
        columns: cols,
        countsBySubject,
      });
    }

    // Stop early if all unseated emptied
    const remaining = Object.values(unseated).reduce((sum, arr) => sum + (arr?.length ?? 0), 0);
    if (remaining === 0) break;
  }

  return { roomPlans, unseated };
}

export type Room = {
  id: string;        // e.g. "1015"
  label: string;     // e.g. "Room 1015"
  columns: number[]; // capacities per column (COL1..COLn)
  twoExamPattern: "alternate"; // odd columns = A, even columns = B
};

export const ROOMS: Room[] = [
  { id: "1015", label: "Room 1015", columns: [5,5,5,5,5], twoExamPattern: "alternate" },
  { id: "1016", label: "Room 1016", columns: [5,5,5,5,5], twoExamPattern: "alternate" },
  { id: "1017", label: "Room 1017", columns: [5,5,5,5,5], twoExamPattern: "alternate" },
  { id: "1018", label: "Room 1018", columns: [5,5,5,5,5,5], twoExamPattern: "alternate" },
  { id: "1019", label: "Room 1019", columns: [5,5,5,5,5,5], twoExamPattern: "alternate" },
  // Room 1021: COL1..COL9 = 7,7,6,6,6,6,6,6,7 (total 57)
  { id: "1021", label: "Room 1021", columns: [7,7,6,6,6,6,6,6,7], twoExamPattern: "alternate" },
];

export function roomCapacity(room: Room) {
  return room.columns.reduce((a, b) => a + b, 0);
}

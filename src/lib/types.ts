export const GROUPS = [
  "Vùng nguyên liệu",
  "Nhà máy",
  "Kho vận",
  "Kênh bán online",
  "Kênh bán truyền thống",
  "Người tiêu dùng",
] as const;

export type GroupName = (typeof GROUPS)[number];
export type OptionKey = "A" | "B" | "C" | "D";

export interface Student {
  id: string;
  student_code: string;
  full_name: string;
  group_name: GroupName;
  total_score: number;
}

export interface Game {
  id: string;
  game_number: number;
  name: string;
  status: "active" | "closed";
  started_at: string | null;
}

export interface PublicQuestion {
  id: string;
  game_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
}

export interface Submission {
  student_id: string;
  game_id: string;
  score: number;
}

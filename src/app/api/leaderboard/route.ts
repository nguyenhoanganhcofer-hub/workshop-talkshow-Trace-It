import { NextResponse } from "next/server";
import { GROUPS } from "@/lib/types";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabase();
    const [{ data: students, error: studentsError }, { data: submissions, error: submissionsError }] =
      await Promise.all([
        supabase.from("students").select("id, student_code, full_name, group_name"),
        supabase.from("submissions").select("student_id, game_id, score"),
      ]);

    if (studentsError) throw studentsError;
    if (submissionsError) throw submissionsError;

    const studentScores = new Map<string, number>();
    for (const row of submissions ?? []) {
      const score = Number(row.score || 0);
      studentScores.set(row.student_id, (studentScores.get(row.student_id) ?? 0) + score);
    }

    const memberCounts = new Map<string, number>(GROUPS.map((group) => [group, 0]));
    for (const student of students ?? []) {
      if (memberCounts.has(student.group_name)) {
        memberCounts.set(student.group_name, (memberCounts.get(student.group_name) ?? 0) + 1);
      }
    }

    const topStudents = (students ?? [])
      .map((student) => ({
        id: student.id,
        full_name: student.full_name,
        group_name: student.group_name,
        total_score: studentScores.get(student.id) ?? 0,
      }))
      .sort((a, b) => b.total_score - a.total_score || a.full_name.localeCompare(b.full_name, "vi"))
      .slice(0, 10);

    const groupScores = GROUPS.map((group) => {
      const memberCount = memberCounts.get(group) ?? 0;
      const gameTotals = new Map<string, number>();
      for (const student of students ?? []) {
        if (student.group_name !== group) continue;
        for (const row of submissions ?? []) {
          if (row.student_id === student.id) {
            gameTotals.set(row.game_id, (gameTotals.get(row.game_id) ?? 0) + Number(row.score || 0));
          }
        }
      }
      const total = [...gameTotals.values()].reduce(
        (sum, gameTotal) => sum + (memberCount ? gameTotal / memberCount : 0),
        0,
      );
      return { group_name: group, member_count: memberCount, total_score: Math.round(total * 10) / 10 };
    }).sort((a, b) => b.total_score - a.total_score);

    return NextResponse.json({ top_students: topStudents, groups: groupScores });
  } catch (error) {
    console.error("Loading leaderboard failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể tải bảng xếp hạng." },
      { status: 500 },
    );
  }
}

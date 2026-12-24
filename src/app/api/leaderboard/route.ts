import { NextResponse } from "next/server";
import { GROUPS } from "@/lib/types";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabase();
    const [
      { data: students, error: studentsError },
      { data: submissions, error: submissionsError },
      { data: games, error: gamesError },
    ] =
      await Promise.all([
        supabase.from("students").select("id, student_code, full_name, group_name"),
        supabase.from("submissions").select("student_id, game_id, score"),
        supabase.from("games").select("id, game_number, name").gte("game_number", 1).lte("game_number", 6),
      ]);

    if (studentsError) throw studentsError;
    if (submissionsError) throw submissionsError;
    if (gamesError) throw gamesError;

    const gameNumbers = Array.from({ length: 6 }, (_, index) => index + 1);
    const gameNumberById = new Map((games ?? []).map((game) => [game.id, game.game_number]));
    const gameScoresByStudent = new Map<string, Map<number, number>>();
    for (const row of submissions ?? []) {
      const gameNumber = gameNumberById.get(row.game_id);
      if (!gameNumber) continue;
      const scores = gameScoresByStudent.get(row.student_id) ?? new Map<number, number>();
      scores.set(gameNumber, (scores.get(gameNumber) ?? 0) + Number(row.score || 0));
      gameScoresByStudent.set(row.student_id, scores);
    }
    const roundScore = (score: number) => Math.round((score + Number.EPSILON) * 100) / 100;
    const studentGameScores = (studentId: string) =>
      Object.fromEntries(gameNumbers.map((gameNumber) => [
        gameNumber,
        roundScore(gameScoresByStudent.get(studentId)?.get(gameNumber) ?? 0),
      ]));

    const memberCounts = new Map<string, number>(GROUPS.map((group) => [group, 0]));
    for (const student of students ?? []) {
      if (memberCounts.has(student.group_name)) {
        memberCounts.set(student.group_name, (memberCounts.get(student.group_name) ?? 0) + 1);
      }
    }

    const allStudents = (students ?? [])
      .map((student) => ({
        id: student.id,
        full_name: student.full_name,
        group_name: student.group_name,
        game_scores: studentGameScores(student.id),
        total_score: roundScore(
          [...(gameScoresByStudent.get(student.id)?.values() ?? [])].reduce((sum, score) => sum + score, 0),
        ),
      }));
    const topStudents = [...allStudents]
      .sort((a, b) => b.total_score - a.total_score || a.full_name.localeCompare(b.full_name, "vi"))
      .slice(0, 10);
    const topStudentsByGame = Object.fromEntries(gameNumbers.map((gameNumber) => [
      gameNumber,
      [...allStudents]
        .sort((a, b) =>
          (b.game_scores[gameNumber] ?? 0) - (a.game_scores[gameNumber] ?? 0)
          || a.full_name.localeCompare(b.full_name, "vi"),
        )
        .slice(0, 10),
    ]));

    const groupScores = GROUPS.map((group) => {
      const memberCount = memberCounts.get(group) ?? 0;
      const gameTotals = new Map<number, number>(gameNumbers.map((gameNumber) => [gameNumber, 0]));
      for (const student of students ?? []) {
        if (student.group_name !== group) continue;
        for (const [gameNumber, score] of gameScoresByStudent.get(student.id) ?? []) {
          gameTotals.set(gameNumber, (gameTotals.get(gameNumber) ?? 0) + score);
        }
      }
      const scores = Object.fromEntries(gameNumbers.map((gameNumber) => [
        gameNumber,
        roundScore(memberCount ? (gameTotals.get(gameNumber) ?? 0) / memberCount : 0),
      ]));
      const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
      return { group_name: group, member_count: memberCount, game_scores: scores, total_score: roundScore(total) };
    }).sort((a, b) => b.total_score - a.total_score);

    const gameNames = new Map((games ?? []).map((game) => [game.game_number, game.name]));
    return NextResponse.json({
      games: gameNumbers.map((game_number) => ({ game_number, name: gameNames.get(game_number) ?? `Trò ${game_number}` })),
      top_students: topStudents,
      top_students_by_game: topStudentsByGame,
      groups: groupScores,
    });
  } catch (error) {
    console.error("Loading leaderboard failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể tải bảng xếp hạng." },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import type { PublicQuestion } from "@/lib/types";

export async function GET(request: Request) {
  try {
    const supabase = getSupabase();
    const [{ data: games, error: gamesError }, { data: questions, error: questionsError }] =
      await Promise.all([
        supabase
          .from("games")
          .select("id, game_number, name, status, started_at")
          .gte("game_number", 1)
          .lte("game_number", 6)
          .order("game_number"),
        supabase
          .from("questions")
          .select("id, game_id, question_text, option_a, option_b, option_c, option_d"),
      ]);

    if (gamesError) throw gamesError;
    if (questionsError) throw questionsError;
    const studentId = new URL(request.url).searchParams.get("student_id");
    const { data: submissions, error: submissionsError } = studentId
      ? await supabase
          .from("submissions")
          .select("game_id, score")
          .eq("student_id", studentId)
      : { data: [], error: null };
    if (submissionsError) throw submissionsError;
    const gameNumberById = new Map((games ?? []).map((game) => [game.id, game.game_number]));
    const passportScores = (submissions ?? []).flatMap((submission) => {
      const gameNumber = gameNumberById.get(submission.game_id);
      return gameNumber
        ? [{ game_number: gameNumber, score: Number(submission.score || 0) }]
        : [];
    });
    const submittedScores = new Map((submissions ?? []).map((submission) => [
      submission.game_id,
      Number(submission.score || 0),
    ]));

    const activeGames = (games ?? []).filter((game) => game.status === "active").map((game) => ({
      ...game,
      submitted_score: submittedScores.get(game.id) ?? null,
      questions: ((questions ?? []) as PublicQuestion[]).filter(
        (question) => question.game_id === game.id,
      ),
    }));

    return NextResponse.json({ games: activeGames, passport_scores: passportScores, server_now: new Date().toISOString() });
  } catch (error) {
    console.error("Loading active games failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể tải trò chơi." },
      { status: 500 },
    );
  }
}

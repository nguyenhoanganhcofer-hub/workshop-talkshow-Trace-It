import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import type { OptionKey } from "@/lib/types";

const VALID_OPTIONS: OptionKey[] = ["A", "B", "C", "D"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      studentId?: string;
      gameId?: string;
      answers?: Record<string, OptionKey>;
    };

    if (!body.studentId || !body.gameId || !body.answers || typeof body.answers !== "object") {
      return NextResponse.json({ error: "Thông tin bài làm chưa đầy đủ." }, { status: 400 });
    }

    const supabase = getSupabase();
    const [{ data: student, error: studentError }, { data: game, error: gameError }] =
      await Promise.all([
        supabase.from("students").select("id, total_score").eq("id", body.studentId).maybeSingle(),
        supabase
          .from("games")
          .select("id, status, started_at")
          .eq("id", body.gameId)
          .maybeSingle(),
      ]);

    if (studentError) throw studentError;
    if (gameError) throw gameError;
    if (!student) return NextResponse.json({ error: "Không tìm thấy hồ sơ sinh viên." }, { status: 404 });
    if (!game || game.status !== "active" || !game.started_at) {
      return NextResponse.json({ error: "Trò chơi không còn mở." }, { status: 409 });
    }

    const elapsed = (Date.now() - new Date(game.started_at).getTime()) / 1000;
    if (!Number.isFinite(elapsed) || elapsed > 305) {
      return NextResponse.json({ error: "Đã hết thời gian nộp bài." }, { status: 410 });
    }

    const { data: previous, error: previousError } = await supabase
      .from("submissions")
      .select("id")
      .eq("student_id", student.id)
      .eq("game_id", game.id)
      .maybeSingle();
    if (previousError) throw previousError;
    if (previous) {
      return NextResponse.json({ error: "Bạn đã nộp bài cho trò chơi này rồi." }, { status: 409 });
    }

    const { data: questions, error: questionsError } = await supabase
      .from("questions")
      .select("id, correct_option")
      .eq("game_id", game.id);
    if (questionsError) throw questionsError;
    if (!questions?.length || questions.length > 3) {
      return NextResponse.json({ error: "Trò chơi chưa có từ 1 đến 3 câu hỏi hợp lệ." }, { status: 409 });
    }

    const questionIds = new Set(questions.map((question) => question.id as string));
    const submittedIds = Object.keys(body.answers);
    if (
      submittedIds.length !== questions.length ||
      submittedIds.some((id) => !questionIds.has(id)) ||
      Object.values(body.answers).some((answer) => !VALID_OPTIONS.includes(answer))
    ) {
      return NextResponse.json({ error: "Câu trả lời không hợp lệ hoặc chưa đầy đủ." }, { status: 400 });
    }

    const score = Math.round(
      (questions.reduce(
        (total, question) =>
          total + (body.answers?.[question.id as string] === question.correct_option ? 1 : 0),
        0,
      ) /
        questions.length) *
        100,
    );

    const { error: insertError } = await supabase.from("submissions").insert({
      student_id: student.id,
      game_id: game.id,
      answers: body.answers,
      score,
      submitted_at: new Date().toISOString(),
    });
    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json({ error: "Bạn đã nộp bài cho trò chơi này rồi." }, { status: 409 });
      }
      throw insertError;
    }

    const { data: allScores, error: scoresError } = await supabase
      .from("submissions")
      .select("score")
      .eq("student_id", student.id);
    if (scoresError) throw scoresError;
    const totalScore = (allScores ?? []).reduce((total, row) => total + Number(row.score || 0), 0);
    const { error: updateError } = await supabase
      .from("students")
      .update({ total_score: totalScore })
      .eq("id", student.id);
    if (updateError) throw updateError;

    return NextResponse.json({ score, total_score: totalScore });
  } catch (error) {
    console.error("Submission failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể nộp bài." },
      { status: 500 },
    );
  }
}

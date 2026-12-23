import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getSupabase } from "@/lib/supabase";

type QuestionInput = {
  id?: string;
  game_id?: string;
  question_text?: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option?: string;
};

function validQuestion(question: QuestionInput) {
  return Boolean(
    question.game_id &&
      question.question_text?.trim() &&
      question.option_a?.trim() &&
      question.option_b?.trim() &&
      question.option_c?.trim() &&
      question.option_d?.trim() &&
      ["A", "B", "C", "D"].includes(question.correct_option ?? ""),
  );
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });
  }
  try {
    const supabase = getSupabase();
    const [{ data: games, error: gamesError }, { data: questions, error: questionsError }] =
      await Promise.all([
        supabase.from("games").select("id, game_number, name, status, started_at").order("game_number"),
        supabase
          .from("questions")
          .select("id, game_id, question_text, option_a, option_b, option_c, option_d, correct_option")
          .order("id"),
      ]);
    if (gamesError) throw gamesError;
    if (questionsError) throw questionsError;
    return NextResponse.json({ games, questions });
  } catch (error) {
    console.error("Loading admin dashboard failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể tải dữ liệu." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });
  }
  try {
    const question = (await request.json()) as QuestionInput;
    if (!validQuestion(question)) {
      return NextResponse.json({ error: "Vui lòng nhập đủ nội dung, bốn lựa chọn và đáp án." }, { status: 400 });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("questions")
      .insert({
        game_id: question.game_id,
        question_text: question.question_text?.trim(),
        option_a: question.option_a?.trim(),
        option_b: question.option_b?.trim(),
        option_c: question.option_c?.trim(),
        option_d: question.option_d?.trim(),
        correct_option: question.correct_option,
      })
      .select("id, game_id, question_text, option_a, option_b, option_c, option_d, correct_option")
      .single();
    if (error) throw error;
    return NextResponse.json({ question: data }, { status: 201 });
  } catch (error) {
    console.error("Creating question failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể thêm câu hỏi." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });
  }
  try {
    const question = (await request.json()) as QuestionInput;
    if (!question.id || !validQuestion(question)) {
      return NextResponse.json({ error: "Dữ liệu câu hỏi chỉnh sửa không hợp lệ." }, { status: 400 });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("questions")
      .update({
        game_id: question.game_id,
        question_text: question.question_text?.trim(),
        option_a: question.option_a?.trim(),
        option_b: question.option_b?.trim(),
        option_c: question.option_c?.trim(),
        option_d: question.option_d?.trim(),
        correct_option: question.correct_option,
      })
      .eq("id", question.id)
      .select("id, game_id, question_text, option_a, option_b, option_c, option_d, correct_option")
      .single();
    if (error) throw error;
    return NextResponse.json({ question: data });
  } catch (error) {
    console.error("Updating question failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể cập nhật câu hỏi." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });
  }
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Thiếu mã câu hỏi." }, { status: 400 });
    const supabase = getSupabase();
    const { error } = await supabase.from("questions").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Deleting question failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể xóa câu hỏi." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getSupabase } from "@/lib/supabase";

const GAME_NAMES = [
  "Vùng nguyên liệu",
  "Nhà máy",
  "Kho vận",
  "Kênh bán online",
  "Kênh bán truyền thống",
  "Người tiêu dùng",
];

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });
  }
  try {
    const supabase = getSupabase();
    const { data: current, error: lookupError } = await supabase
      .from("games")
      .select("id, game_number, name, status, started_at")
      .order("game_number");
    if (lookupError) throw lookupError;

    for (const [index, name] of GAME_NAMES.entries()) {
      if (!(current ?? []).some((game) => game.game_number === index + 1)) {
        const { error } = await supabase.from("games").insert({
          game_number: index + 1,
          name: `Trò ${index + 1} · ${name}`,
          status: "closed",
          started_at: null,
        });
        if (error) throw error;
      }
    }

    const { data: games, error } = await supabase
      .from("games")
      .select("id, game_number, name, status, started_at")
      .order("game_number");
    if (error) throw error;
    return NextResponse.json({ games });
  } catch (error) {
    console.error("Loading games failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể tải trò chơi." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { gameId?: string; action?: string };
    if (body.action === "reset") {
      const supabase = getSupabase();
      const { error: submissionError } = await supabase.from("submissions").delete().not("id", "is", null);
      if (submissionError) throw submissionError;
      const { error: studentError } = await supabase.from("students").delete().not("id", "is", null);
      if (studentError) throw studentError;
      const { error: gameError } = await supabase
        .from("games")
        .update({ status: "closed", started_at: null })
        .not("id", "is", null);
      if (gameError) throw gameError;
      return NextResponse.json({ ok: true });
    }

    if (!body.gameId || !["open", "close"].includes(body.action ?? "")) {
      return NextResponse.json({ error: "Thao tác trò chơi không hợp lệ." }, { status: 400 });
    }
    const supabase = getSupabase();
    if (body.action === "open") {
      const { data: questions, error: questionError } = await supabase
        .from("questions")
        .select("id")
        .eq("game_id", body.gameId);
      if (questionError) throw questionError;
      if (!questions?.length || questions.length > 3) {
        return NextResponse.json({ error: "Cần có từ 1 đến 3 câu hỏi trước khi mở trò." }, { status: 409 });
      }
    }
    const { data, error } = await supabase
      .from("games")
      .update(
        body.action === "open"
          ? { status: "active", started_at: new Date().toISOString() }
          : { status: "closed" },
      )
      .eq("id", body.gameId)
      .select("id, game_number, name, status, started_at")
      .single();
    if (error) throw error;
    return NextResponse.json({ game: data });
  } catch (error) {
    console.error("Updating game failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể cập nhật trò chơi." }, { status: 500 });
  }
}

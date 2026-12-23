import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      studentCode?: string;
    };
    const fullName = body.fullName?.trim();
    const studentCode = body.studentCode?.trim();

    if (!fullName || fullName.length > 120) {
      return NextResponse.json({ error: "Vui lòng nhập họ tên hợp lệ." }, { status: 400 });
    }
    if (!studentCode || !/^\d{8,12}$/.test(studentCode)) {
      return NextResponse.json({ error: "MSSV phải gồm 8–12 chữ số." }, { status: 400 });
    }

    const { data, error } = await getSupabase().rpc("traceit_check_in", {
      p_student_code: studentCode,
      p_full_name: fullName,
    });
    if (error) throw error;
    const record = Array.isArray(data) ? data[0] : data;
    if (!record) throw new Error("Không nhận được hồ sơ check-in từ cơ sở dữ liệu.");
    const student = {
      id: record.id,
      student_code: record.student_code,
      full_name: record.full_name,
      group_name: record.group_name,
      total_score: record.total_score,
    };
    return NextResponse.json({ student }, { status: 201 });
  } catch (error) {
    console.error("Check-in failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể check-in." },
      { status: 500 },
    );
  }
}

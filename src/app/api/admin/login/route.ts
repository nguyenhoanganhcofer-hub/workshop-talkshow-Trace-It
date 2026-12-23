import { NextResponse } from "next/server";
import { setAdminCookie, verifyPin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pin?: string };
    if (!body.pin || !verifyPin(body.pin)) {
      return NextResponse.json({ error: "Mã PIN không chính xác." }, { status: 401 });
    }
    await setAdminCookie();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin login failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể đăng nhập." },
      { status: 500 },
    );
  }
}

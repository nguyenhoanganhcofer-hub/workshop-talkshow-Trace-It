"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Check, CircleHelp, LogOut, Plus, RefreshCw, Save, ShieldCheck, Trash2 } from "lucide-react";
import type { Game, OptionKey } from "@/lib/types";
import BrandLink from "../components/BrandLink";

type Question = {
  id: string;
  game_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: OptionKey;
};
type QuestionForm = Omit<Question, "id">;
type Dashboard = { games: Game[]; questions: Question[] };
const EMPTY_FORM: QuestionForm = {
  game_id: "",
  question_text: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "A",
};
const OPTIONS: OptionKey[] = ["A", "B", "C", "D"];

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Yêu cầu chưa thực hiện được.");
  return data;
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pin, setPin] = useState("");
  const [dashboard, setDashboard] = useState<Dashboard>({ games: [], questions: [] });
  const [form, setForm] = useState<QuestionForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [qrUrl, setQrUrl] = useState("http://localhost:3000/");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async () => {
    const { games } = await requestJson<{ games: Game[] }>("/api/admin/games", { cache: "no-store" });
    const { questions } = await requestJson<{ questions: Question[] }>("/api/admin/questions", { cache: "no-store" });
    setDashboard({ games, questions });
    setForm((current) => ({ ...current, game_id: current.game_id || games[0]?.id || "" }));
  }, []);

  useEffect(() => {
    setQrUrl(`${window.location.origin}/`);
    void requestJson<{ authenticated: boolean }>("/api/admin/session", { cache: "no-store" })
      .then(async ({ authenticated: loggedIn }) => {
        setAuthenticated(loggedIn);
        if (loggedIn) await loadDashboard();
      })
      .catch((sessionError) => setError(sessionError instanceof Error ? sessionError.message : "Không thể kiểm tra phiên."))
      .finally(() => setChecking(false));
  }, [loadDashboard]);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/admin/login", { method: "POST", body: JSON.stringify({ pin }) });
      setAuthenticated(true);
      setPin("");
      await loadDashboard();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Không thể đăng nhập.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await requestJson("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setDashboard({ games: [], questions: [] });
  }

  async function saveQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/admin/questions", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(editingId ? { ...form, id: editingId } : form),
      });
      setNotice(editingId ? "Đã cập nhật câu hỏi." : "Đã thêm câu hỏi.");
      setForm({ ...EMPTY_FORM, game_id: form.game_id });
      setEditingId("");
      await loadDashboard();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Không thể lưu câu hỏi.");
    } finally {
      setBusy(false);
    }
  }

  function editQuestion(question: Question) {
    setEditingId(question.id);
    setForm({
      game_id: question.game_id,
      question_text: question.question_text,
      option_a: question.option_a,
      option_b: question.option_b,
      option_c: question.option_c,
      option_d: question.option_d,
      correct_option: question.correct_option,
    });
    document.getElementById("question-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function deleteQuestion(id: string) {
    if (!window.confirm("Bạn chắc chắn muốn xóa câu hỏi này?")) return;
    setError("");
    try {
      await requestJson(`/api/admin/questions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setNotice("Đã xóa câu hỏi.");
      await loadDashboard();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Không thể xóa câu hỏi.");
    }
  }

  async function updateGame(game: Game, action: "open" | "close") {
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/admin/games", {
        method: "POST",
        body: JSON.stringify({ gameId: game.id, action }),
      });
      setNotice(action === "open" ? `Đã mở ${game.name}.` : `Đã kết thúc ${game.name}.`);
      await loadDashboard();
    } catch (gameError) {
      setError(gameError instanceof Error ? gameError.message : "Không thể cập nhật trò chơi.");
    } finally {
      setBusy(false);
    }
  }

  async function loadSamples() {
    setBusy(true);
    setError("");
    const sampleQuestions = [
      ["Chuỗi cung ứng bắt đầu từ đâu?", "Nhà máy", "Vùng nguyên liệu", "Cửa hàng", "Người tiêu dùng", "B"],
      ["Đâu là mục tiêu của truy xuất nguồn gốc?", "Tăng thời gian lưu kho", "Giảm chất lượng", "Minh bạch hành trình sản phẩm", "Tạo thêm trung gian", "C"],
      ["Kiểm soát chất lượng tại nhà máy giúp ích gì?", "Đảm bảo sản phẩm đạt chuẩn", "Tăng phế phẩm", "Bỏ qua kiểm định", "Kéo dài sản xuất", "A"],
      ["Kho vận tối ưu cần ưu tiên điều gì?", "Tăng quãng đường", "Giảm khả năng theo dõi", "Bỏ kế hoạch giao nhận", "Đúng hàng, đúng nơi, đúng thời điểm", "D"],
      ["Lợi thế nổi bật của kênh bán online là gì?", "Không cần thông tin sản phẩm", "Tiếp cận khách hàng trên nền tảng số", "Không thể đo lường", "Chỉ bán tại một địa điểm", "B"],
      ["Điều gì giúp cửa hàng truyền thống tạo niềm tin?", "Tư vấn trực tiếp và sản phẩm minh bạch", "Ẩn nguồn gốc", "Bỏ bảo quản", "Không tiếp nhận phản hồi", "A"],
      ["Bao bì phù hợp giúp bảo vệ sản phẩm ở giai đoạn nào?", "Chỉ khi quảng cáo", "Trong lưu kho và vận chuyển", "Chỉ khi thanh toán", "Không có tác dụng", "B"],
      ["Thông tin giao hàng rõ ràng giúp khách hàng?", "Khó theo dõi đơn hàng", "Tăng thời gian chờ", "Chủ động nhận hàng", "Không biết điểm bán", "C"],
      ["Dữ liệu tồn kho chính xác giúp nhà bán lẻ?", "Bổ sung hàng hợp lý", "Tăng hàng hết hạn", "Không biết nhu cầu", "Ngừng phục vụ khách", "A"],
      ["Khi nhận hàng, người tiêu dùng nên ưu tiên kiểm tra?", "Màu quảng cáo", "Số lượt thích", "Giá của sản phẩm khác", "Nhãn, hạn dùng và tình trạng bao bì", "D"],
      ["Phản hồi của khách hàng giúp chuỗi cung ứng?", "Ngừng cải tiến", "Cải thiện sản phẩm và dịch vụ", "Ẩn dữ liệu", "Tăng lỗi lặp lại", "B"],
      ["Một chuỗi cung ứng bền vững cần quan tâm?", "Chỉ tốc độ bán", "Chỉ bao bì", "Hiệu quả, con người và môi trường", "Tăng lãng phí", "C"],
    ] as const;
    try {
      const { games, questions } = dashboard;
      if (games.length !== 6) throw new Error("Chưa tải đủ 6 trò chơi, hãy làm mới trang.");
      let added = 0;
      for (const [index, game] of games.entries()) {
        if (questions.some((question) => question.game_id === game.id)) continue;
        const [first, second] = sampleQuestions.slice(index * 2, index * 2 + 2);
        for (const row of [first, second]) {
          await requestJson("/api/admin/questions", {
            method: "POST",
            body: JSON.stringify({
              game_id: game.id,
              question_text: row[0],
              option_a: row[1],
              option_b: row[2],
              option_c: row[3],
              option_d: row[4],
              correct_option: row[5],
            }),
          });
          added += 1;
        }
      }
      setNotice(added ? `Đã nạp ${added} câu hỏi mẫu.` : "Các trò đã có câu hỏi, không có dữ liệu mẫu mới được thêm.");
      await loadDashboard();
    } catch (sampleError) {
      setError(sampleError instanceof Error ? sampleError.message : "Không thể nạp dữ liệu mẫu.");
    } finally {
      setBusy(false);
    }
  }

  async function resetData() {
    if (!window.confirm("Xóa toàn bộ sinh viên, bài nộp và đóng cả 6 trò? Thao tác này không thể hoàn tác.")) return;
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/admin/games", { method: "POST", body: JSON.stringify({ action: "reset" }) });
      setNotice("Đã xóa dữ liệu test và đóng tất cả trò chơi.");
      await loadDashboard();
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Không thể reset dữ liệu.");
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <div className="grid min-h-screen place-items-center text-sm text-[#62756c]">Đang kiểm tra phiên quản trị…</div>;

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-14 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <BrandLink />
        <div className="flex items-center gap-3 text-sm font-semibold text-[#52655d]">
          <Link href="/" className="hover:text-[#14594b]"><ArrowLeft className="mr-1 inline" size={15} /> Trang chủ</Link>
          {authenticated && <button onClick={logout} className="rounded-full border border-[#dce4dc] px-3 py-2 hover:bg-white"><LogOut className="mr-1 inline" size={15} /> Đăng xuất</button>}
        </div>
      </header>

      <div className="mb-7 rounded-[1.7rem] bg-[#114d42] px-6 py-7 text-white sm:px-9 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#c7e0d1]">Control room · Trace It!</p><h1 className="mt-2 text-balance text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl md:text-6xl">Bàn điều phối sự kiện</h1><p className="mt-2 max-w-2xl break-words text-pretty text-sm leading-6 text-[#d3e4da]">Quản lý nội dung thử thách, bật trò chơi và theo dõi không khí hội trường.</p></div>
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-[#d5e8dc]"><ShieldCheck size={16} /> Khu vực Ban tổ chức</div>
        </div>
      </div>

      {!authenticated ? (
        <section className="mx-auto max-w-md rounded-[1.7rem] border border-[#e1e6de] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf3eb] text-[#14594b]"><ShieldCheck /></div>
          <h2 className="text-balance text-2xl font-bold leading-snug sm:text-3xl">Đăng nhập quản trị</h2>
          <p className="mt-2 text-sm leading-6 text-[#718078]">Nhập mã PIN do Ban tổ chức cung cấp để tiếp tục.</p>
          <form onSubmit={login} className="mt-6 space-y-4">
            <label className="block text-sm font-bold">Mã PIN<input type="password" value={pin} onChange={(event) => setPin(event.target.value)} autoComplete="current-password" required className="mt-2 w-full rounded-xl border border-[#dce4dc] bg-[#fcfcf9] px-4 py-3 font-mono font-normal tabular-nums outline-none focus:border-[#287b65] focus:ring-2 focus:ring-[#287b65]/10" placeholder="••••••••" /></label>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-full bg-[#14594b] py-3 font-bold text-white hover:bg-[#0d473b] disabled:opacity-60">{busy ? "Đang xác thực…" : "Vào trang quản trị"}</button>
          </form>
        </section>
      ) : (
        <>
          <div className="mb-6 grid gap-5 lg:grid-cols-[1fr_300px]">
            <section className="rounded-[1.7rem] border border-[#e1e6de] bg-white p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#e77b43]">Live control</p><h2 className="mt-1 text-balance text-2xl font-bold leading-snug sm:text-3xl">Sáu chặng thử thách</h2></div>
                <button onClick={() => void loadDashboard().catch((loadError) => setError(loadError.message))} className="rounded-full border border-[#dce4dc] px-3 py-2 text-sm font-semibold text-[#456158] hover:bg-[#f8faf6]"><RefreshCw className="mr-1 inline" size={14} /> Làm mới</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {dashboard.games.map((game) => {
                  const count = dashboard.questions.filter((question) => question.game_id === game.id).length;
                  return (
                    <article key={game.id} className="rounded-2xl border border-[#e4e9e2] bg-[#fcfcf9] p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div><span className="whitespace-nowrap text-[11px] font-black uppercase tracking-[.15em] text-[#de7843]">CHẶNG 0{game.game_number}</span><h3 className="mt-1 break-words text-pretty font-bold">{game.name}</h3></div>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${game.status === "active" ? "bg-[#dff2e4] text-[#176345]" : "bg-[#edf0eb] text-[#79857e]"}`}>{game.status === "active" ? "Đang mở" : "Đã đóng"}</span>
                      </div>
                      <p className="mt-2 text-xs text-[#718078]">{count} câu hỏi{game.started_at ? ` · Bắt đầu ${new Date(game.started_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : ""}</p>
                      {game.status === "active" ? (
                        <button disabled={busy} onClick={() => void updateGame(game, "close")} className="mt-4 w-full rounded-full border border-[#e6b29a] py-2 text-sm font-bold text-[#ae542f] hover:bg-[#fff3eb] disabled:opacity-50">Kết thúc trò chơi</button>
                      ) : (
                        <button disabled={busy || count < 1 || count > 3} onClick={() => void updateGame(game, "open")} className="mt-4 w-full rounded-full bg-[#14594b] py-2 text-sm font-bold text-white hover:bg-[#0d473b] disabled:cursor-not-allowed disabled:opacity-40">Mở trò chơi</button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
            <aside className="flex flex-col items-center justify-center rounded-[1.7rem] border border-[#e1e6de] bg-[#fffefa] p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#e77b43]">Quét để check-in</p>
              <h2 className="mt-1 whitespace-nowrap text-lg font-bold">TRACE IT! sinh viên</h2>
              <div className="my-4 rounded-2xl border border-[#e7e9e1] bg-white p-3"><QRCodeSVG value={qrUrl} size={180} level="H" includeMargin /></div>
              <p className="max-w-[240px] break-all text-xs text-[#687970]">{qrUrl}</p>
            </aside>
          </div>

          <section id="question-editor" className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
            <div className="rounded-[1.7rem] border border-[#e1e6de] bg-white p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#e77b43]">Question studio</p><h2 className="mt-1 text-balance text-2xl font-bold leading-snug sm:text-3xl">{editingId ? "Chỉnh sửa câu hỏi" : "Thêm câu hỏi"}</h2></div>
                <CircleHelp className="text-[#9bb6a5]" />
              </div>
              <form className="space-y-3" onSubmit={saveQuestion}>
                <label className="block text-sm font-bold">Trò chơi<select value={form.game_id} onChange={(event) => setForm((current) => ({ ...current, game_id: event.target.value }))} required className="mt-1.5 w-full rounded-xl border border-[#dce4dc] bg-white px-3 py-2.5 font-normal">
                  {dashboard.games.map((game) => <option key={game.id} value={game.id}>Trò {game.game_number} · {game.name}</option>)}
                </select></label>
                <label className="block text-sm font-bold">Nội dung câu hỏi<textarea value={form.question_text} onChange={(event) => setForm((current) => ({ ...current, question_text: event.target.value }))} required rows={2} className="mt-1.5 w-full resize-y rounded-xl border border-[#dce4dc] px-3 py-2.5 font-normal outline-none focus:border-[#287b65]" placeholder="Nhập nội dung câu hỏi…" /></label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {OPTIONS.map((option) => {
                    const key = `option_${option.toLowerCase()}` as "option_a" | "option_b" | "option_c" | "option_d";
                    return <label key={option} className="block text-xs font-bold text-[#66766e]">Lựa chọn {option}<input value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} required className="mt-1 block w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm font-normal text-[#172826] outline-none focus:border-[#287b65]" /></label>;
                  })}
                </div>
                <label className="block text-sm font-bold">Đáp án đúng<select value={form.correct_option} onChange={(event) => setForm((current) => ({ ...current, correct_option: event.target.value as OptionKey }))} className="mt-1.5 w-full rounded-xl border border-[#dce4dc] bg-white px-3 py-2.5 font-normal">
                  {OPTIONS.map((option) => <option key={option} value={option}>Lựa chọn {option}</option>)}
                </select></label>
                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
                {notice && <p role="status" className="rounded-xl bg-[#edf5ee] px-4 py-3 text-sm text-[#14594b]">{notice}</p>}
                <div className="flex gap-2 pt-2">
                  <button disabled={busy} className="flex-1 rounded-full bg-[#14594b] py-3 font-bold text-white hover:bg-[#0d473b] disabled:opacity-60">{editingId ? <><Save className="mr-1 inline" size={16} /> Lưu thay đổi</> : <><Plus className="mr-1 inline" size={17} /> Thêm câu hỏi</>}</button>
                  {editingId && <button type="button" onClick={() => { setEditingId(""); setForm({ ...EMPTY_FORM, game_id: form.game_id }); }} className="rounded-full border border-[#dce4dc] px-4 py-3 text-sm font-bold">Hủy</button>}
                </div>
              </form>
            </div>

            <div className="rounded-[1.7rem] border border-[#e1e6de] bg-white p-5 sm:p-7">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#e77b43]">Thư viện câu hỏi</p><h2 className="mt-1 text-balance text-2xl font-bold leading-snug sm:text-3xl">Nội dung trò chơi</h2></div>
                <button disabled={busy || dashboard.games.length !== 6} onClick={() => void loadSamples()} className="rounded-full border border-[#dce4dc] px-3 py-2 text-xs font-bold text-[#14594b] hover:bg-[#f4f8f2] disabled:opacity-50">Nạp dữ liệu câu hỏi mẫu</button>
              </div>
              <div className="max-h-[660px] space-y-4 overflow-auto pr-1">
                {dashboard.games.map((game) => {
                  const questions = dashboard.questions.filter((question) => question.game_id === game.id);
                  return (
                    <div key={game.id} className="rounded-2xl bg-[#f7f8f4] p-4">
                      <div className="mb-2 flex items-center justify-between"><h3 className="break-words text-pretty text-sm font-bold">Trò {game.game_number} · {game.name}</h3><span className="whitespace-nowrap text-xs text-[#7b8981]">{questions.length} câu</span></div>
                      {questions.length === 0 ? <p className="py-2 text-xs text-[#849188]">Chưa có câu hỏi.</p> : questions.map((question, index) => (
                        <div key={question.id} className="flex items-start justify-between gap-3 border-t border-[#e7eae3] py-3">
                          <div className="min-w-0"><p className="break-words text-pretty text-base leading-relaxed">{index + 1}. {question.question_text}</p><p className="mt-1 text-xs text-[#728078]">Đáp án đúng: <b className="text-[#14594b]">{question.correct_option}</b></p></div>
                          <div className="flex shrink-0 gap-1">
                            <button onClick={() => editQuestion(question)} aria-label="Sửa câu hỏi" className="rounded-lg p-2 text-[#41675b] hover:bg-white"><Save size={15} /></button>
                            <button onClick={() => void deleteQuestion(question.id)} aria-label="Xóa câu hỏi" className="rounded-lg p-2 text-[#a75a41] hover:bg-white"><Trash2 size={15} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
              <button disabled={busy} onClick={() => void resetData()} className="mt-5 w-full rounded-full border border-[#e5b7a4] py-3 text-sm font-bold text-[#a54c30] hover:bg-[#fff5ef] disabled:opacity-50"><Trash2 className="mr-1 inline" size={15} /> Reset dữ liệu test</button>
            </div>
          </section>
        </>
      )}
      <footer className="flex justify-between py-8 text-xs text-[#839087]"><span>TRACE IT! · Ban tổ chức</span><Link href="/" className="hover:text-[#14594b]">Trang sinh viên <ArrowLeft className="ml-1 inline" size={13} /></Link></footer>
    </main>
  );
}

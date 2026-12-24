"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, CheckCircle2, Clock3, LogOut, RefreshCw, Sparkles } from "lucide-react";
import type { Game, OptionKey, PublicQuestion, Student } from "@/lib/types";
import BrandLink from "./components/BrandLink";

type ActiveGame = Game & { questions: PublicQuestion[]; submitted_score: number | null };
type SessionData = { student: Student; expiresAt: number };
type GamePayload = {
  games: ActiveGame[];
  passport_scores: { game_number: number; score: number }[];
  server_now: string;
};
const SESSION_KEY = "traceit_student_session";
const SESSION_TTL = 30 * 60 * 1000;
const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Yêu cầu chưa thực hiện được.");
  return data;
}

function StudentQuiz({ game, serverOffset, studentId, onSubmitted }: {
  game: ActiveGame;
  serverOffset: number;
  studentId: string;
  onSubmitted: (gameId: string, gameNumber: number, score: number, totalScore: number) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const update = () => {
      const started = new Date(game.started_at ?? "").getTime();
      const elapsed = (Date.now() + serverOffset - started) / 1000;
      setSecondsLeft(Math.max(0, Math.ceil(300 - elapsed)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [game.started_at, serverOffset]);

  async function submit() {
    if (Object.keys(answers).length !== game.questions.length) {
      setError("Bạn hãy trả lời tất cả câu hỏi trước khi nộp nhé.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const result = await jsonRequest<{ score: number; total_score: number }>("/api/submissions", {
        method: "POST",
        body: JSON.stringify({ studentId, gameId: game.id, answers }),
      });
      onSubmitted(game.id, game.game_number, result.score, result.total_score);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể nộp bài.");
    } finally {
      setSubmitting(false);
    }
  }

  const expired = secondsLeft <= 0;
  const formatted = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <article className="overflow-hidden rounded-[1.7rem] border border-[#d9e3dc] bg-white shadow-[0_20px_70px_rgba(27,65,56,.08)]">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#114d42] px-6 py-5 text-white sm:px-8">
        <div>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-[.22em] text-[#c2e0d1]">Đang diễn ra</div>
          <h2 className="text-xl font-black sm:text-2xl">{game.name}</h2>
        </div>
        <div className={`flex items-center gap-2 rounded-full px-4 py-2 font-mono text-lg font-bold ${secondsLeft < 60 ? "bg-[#f3b35a] text-[#3d2810]" : "bg-white/15"}`}>
          <Clock3 size={18} /> {formatted}
        </div>
      </div>
      <div className="space-y-7 p-5 sm:p-8">
        {game.questions.map((question, index) => (
          <fieldset key={question.id} className="space-y-3">
            <legend className="mb-3 break-words text-pretty text-base font-bold leading-relaxed sm:text-lg">
              <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e6f0e9] text-sm text-[#145747]">{index + 1}</span>
              {question.question_text}
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {OPTION_KEYS.map((key) => {
                const text = question[`option_${key.toLowerCase()}` as "option_a" | "option_b" | "option_c" | "option_d"];
                const selected = answers[question.id] === key;
                return (
                  <label key={key} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${selected ? "border-[#19745f] bg-[#edf6ef] ring-1 ring-[#19745f]" : "border-[#e2e8e1] hover:border-[#9dbeb0] hover:bg-[#fbfcf9]"}`}>
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      value={key}
                      checked={selected}
                      disabled={expired || submitting}
                      onChange={() => setAnswers((current) => ({ ...current, [question.id]: key }))}
                      className="mt-1 accent-[#12614f]"
                    />
                    <span className="break-words text-pretty text-base leading-relaxed sm:text-lg"><b className="mr-1 text-[#176451]">{key}.</b>{text}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-col items-start justify-between gap-3 border-t border-[#edf0eb] pt-5 sm:flex-row sm:items-center">
          <p className="text-xs leading-5 text-[#6b7b74]">Mỗi sinh viên chỉ được nộp một lần. Hệ thống sẽ xác thực thời gian trên máy chủ.</p>
          <button onClick={submit} disabled={submitting || expired} className="w-full rounded-full bg-[#e77b43] px-6 py-3 font-bold text-white transition hover:bg-[#ca6230] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
            {expired ? "Đã hết giờ" : submitting ? "Đang nộp bài…" : "Nộp bài"}
            {!expired && !submitting && <ArrowRight className="ml-2 inline" size={17} />}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [student, setStudent] = useState<Student | null>(null);
  const [name, setName] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [games, setGames] = useState<ActiveGame[]>([]);
  const [serverOffset, setServerOffset] = useState(0);
  const [scoreByGame, setScoreByGame] = useState<Record<string, number>>({});
  const [passportScores, setPassportScores] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refreshGames = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const url = student ? `/api/games?student_id=${encodeURIComponent(student.id)}` : "/api/games";
      const result = await jsonRequest<GamePayload>(url, { cache: "no-store" });
      setGames(result.games);
      setServerOffset(new Date(result.server_now).getTime() - Date.now());
      const refreshedScores = result.passport_scores.reduce<Record<number, number>>(
        (scores, { game_number, score }) => {
          scores[game_number] = score;
          return scores;
        },
        {},
      );
      setPassportScores(refreshedScores);
      const refreshedTotal = Object.values(refreshedScores).reduce((total, score) => total + score, 0);
      setStudent((current) => current && current.total_score !== refreshedTotal
        ? { ...current, total_score: refreshedTotal }
        : current);
      setScoreByGame((current) => ({
        ...current,
        ...Object.fromEntries(
          result.games
            .filter((game) => game.submitted_score !== null)
            .map((game) => [game.id, game.submitted_score as number]),
        ),
      }));
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Không thể cập nhật trò chơi.");
    } finally {
      setRefreshing(false);
    }
  }, [student]);

  const rememberStudent = useCallback((data: Student) => {
    const session = { student: data, expiresAt: Date.now() + SESSION_TTL } satisfies SessionData;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setStudent(data);
    setName(data.full_name);
    setStudentCode(data.student_code);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as SessionData;
        if (saved.student?.id && saved.expiresAt > Date.now()) {
          setStudent(saved.student);
          setName(saved.student.full_name);
          setStudentCode(saved.student.student_code);
        } else {
          localStorage.removeItem(SESSION_KEY);
        }
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  useEffect(() => {
    if (!student) return;
    void refreshGames();
    const refresh = window.setInterval(() => void refreshGames(), 10_000);
    const extendSession = () => {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw) as SessionData;
        if (saved.expiresAt <= Date.now()) {
          localStorage.removeItem(SESSION_KEY);
          setStudent(null);
          return;
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify({ ...saved, expiresAt: Date.now() + SESSION_TTL }));
      } catch {
        localStorage.removeItem(SESSION_KEY);
      }
    };
    const activityEvents = ["pointerdown", "keydown", "touchstart"];
    activityEvents.forEach((event) => window.addEventListener(event, extendSession, { passive: true }));
    return () => {
      window.clearInterval(refresh);
      activityEvents.forEach((event) => window.removeEventListener(event, extendSession));
    };
  }, [student, refreshGames]);

  async function checkIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const result = await jsonRequest<{ student: Student }>("/api/check-in", {
        method: "POST",
        body: JSON.stringify({ fullName: name, studentCode }),
      });
      rememberStudent(result.student);
      setMessage(`Chào mừng ${result.student.full_name} quay lại hành trình Trace It!`);
    } catch (checkInError) {
      setError(checkInError instanceof Error ? checkInError.message : "Check-in chưa thành công.");
    } finally {
      setLoading(false);
    }
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    setStudent(null);
    setGames([]);
    setScoreByGame({});
    setMessage("Bạn đã đăng xuất khỏi thiết bị này.");
  }

  function recordGameScore(gameId: string, gameNumber: number, score: number, totalScore: number) {
    setScoreByGame((current) => ({ ...current, [gameId]: score }));
    setPassportScores((current) => ({ ...current, [gameNumber]: score }));
    if (student) {
      const updatedStudent = { ...student, total_score: totalScore };
      setStudent(updatedStudent);
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as SessionData;
          localStorage.setItem(SESSION_KEY, JSON.stringify({ ...saved, student: updatedStudent }));
        }
      } catch {
        setError("Điểm đã được ghi nhận, nhưng không thể cập nhật phiên trên thiết bị này.");
      }
    }
    setMessage("Bài làm đã được ghi nhận. Chúc mừng bạn!");
  }

  const groupOrdinal = useMemo(() => student?.group_name ?? "", [student]);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-16 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <BrandLink />
        <nav className="flex items-center gap-2 text-sm font-semibold text-[#49605a] sm:gap-5">
          <Link className="hidden hover:text-[#14594b] sm:block" href="/leaderboard">Bảng xếp hạng</Link>
          <Link className="rounded-full border border-[#d9e3dc] px-4 py-2 hover:bg-white" href="/admin">Ban tổ chức</Link>
        </nav>
      </header>

      <section className="relative overflow-hidden rounded-[2rem] bg-[#114d42] px-6 py-10 text-white sm:px-12 sm:py-14">
        <div className="grain pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative z-10 grid items-end gap-8 md:grid-cols-[1.3fr_.7fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[.19em] text-[#c8e3d3]">
              <Sparkles size={14} />               Workshop · Talkshow · Trace the chain
            </div>
            <p className="mb-1 text-sm font-semibold tracking-wide text-[#bbd9c9]">THE SUPPLY CHAIN EXPERIENCE</p>
            <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl md:text-6xl">
              TRACE<br /><span className="text-[#f1a36e]">IT!</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-6 text-[#d3e4da] sm:text-base">
              Từ vùng nguyên liệu đến tay người tiêu dùng — cùng truy vết hành trình, kết nối đội nhóm và chinh phục thử thách.
            </p>
          </div>
          <div className="flex items-end justify-between gap-4 border-t border-white/20 pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <div>
              <p className="text-4xl font-black tracking-tight">300<span className="text-[#f1a36e]">+</span></p>
              <p className="mt-1 text-xs uppercase tracking-[.18em] text-[#c5ddce]">Sinh viên · 6 đội chơi</p>
            </div>
            <ArrowDownRight className="mb-1 text-[#f1a36e]" size={38} strokeWidth={1.3} />
          </div>
        </div>
      </section>

      <section className="mt-7 grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <div className="rounded-[1.7rem] border border-[#e1e6de] bg-white p-5 shadow-[0_14px_45px_rgba(27,65,56,.05)] sm:p-7">
          {!student ? (
            <>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-[#e77b43]">Bắt đầu hành trình</p>
                <h2 className="mt-2 text-balance text-2xl font-bold leading-snug sm:text-3xl">Check-in sinh viên</h2>
                <p className="mt-2 text-sm leading-6 text-[#718078]">Nhập thông tin để nhận đội và tham gia các thử thách trực tiếp.</p>
              </div>
              <form className="space-y-4" onSubmit={checkIn}>
                <label className="block text-sm font-bold">
                  Họ và tên
                  <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} placeholder="Nguyễn Minh Anh" className="mt-2 w-full rounded-xl border border-[#dce4dc] bg-[#fcfcf9] px-4 py-3 font-normal outline-none transition focus:border-[#287b65] focus:ring-2 focus:ring-[#287b65]/10" />
                </label>
                <label className="block text-sm font-bold">
                  Mã số sinh viên
                  <input value={studentCode} onChange={(event) => setStudentCode(event.target.value.replace(/\D/g, "").slice(0, 12))} required inputMode="numeric" pattern="[0-9]{8,12}" minLength={8} maxLength={12} placeholder="8–12 chữ số" className="mt-2 w-full rounded-xl border border-[#dce4dc] bg-[#fcfcf9] px-4 py-3 font-normal outline-none transition focus:border-[#287b65] focus:ring-2 focus:ring-[#287b65]/10" />
                </label>
                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
                <button disabled={loading} className="w-full rounded-full bg-[#14594b] px-5 py-3.5 font-bold text-white transition hover:bg-[#0d473b] disabled:opacity-60">
                  {loading ? "Đang xác nhận…" : "Check-in & vào sự kiện"} <ArrowRight className="ml-2 inline" size={17} />
                </button>
              </form>
              <p className="mt-4 text-center text-xs leading-5 text-[#839087]">Đã từng check-in? Dùng đúng MSSV để tiếp tục hồ sơ và điểm số của bạn.</p>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.2em] text-[#e77b43]">Bạn đã sẵn sàng</p>
                  <h2 className="mt-2 break-words text-pretty text-2xl font-bold leading-snug sm:text-3xl">{student.full_name}</h2>
                  <p className="mt-1 font-mono text-sm tabular-nums text-[#718078]">MSSV {student.student_code}</p>
                </div>
                <button onClick={signOut} aria-label="Đăng xuất" className="rounded-full border border-[#e2e8e1] p-2.5 text-[#60746b] hover:bg-[#f4f7f2]"><LogOut size={17} /></button>
              </div>
              <div className="grain relative mt-5 overflow-hidden rounded-[1.35rem] border border-[#c6a363]/45 bg-gradient-to-br from-[#123e36] via-[#14594b] to-[#0d342e] p-4 text-white shadow-[0_16px_34px_rgba(17,77,66,.2)] sm:p-5">
                <div className="pointer-events-none absolute inset-0 opacity-20" />
                <div className="relative">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="whitespace-nowrap text-[10px] font-extrabold uppercase tracking-[.16em] text-[#f0c77c]">TRACE IT! · Digital Passport</p>
                      <h3 className="mt-1 text-balance text-lg font-extrabold leading-snug">HỘ CHIẾU SỐ TRACE IT!</h3>
                    </div>
                    <CheckCircle2 className="shrink-0 text-[#9be0b2]" size={21} />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#f0c77c]/40 bg-[#f0c77c]/15 px-3 py-1 text-xs font-bold text-[#ffe0a2]">{groupOrdinal}</span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#a5e1b5]/15 px-2.5 py-1 text-[10px] font-bold text-[#b8f0c6]"><CheckCircle2 size={12} /> ĐÃ XÁC THỰC</span>
                  </div>
                  <div className="mt-4 border-t border-white/15 pt-3">
                    <p className="text-xs font-medium text-[#c5dbd1]">Họ và tên</p>
                    <p className="break-words text-pretty text-base font-bold">{student.full_name}</p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[#c5dbd1]">MSSV · {student.student_code}</p>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-2 rounded-xl border border-white/10 bg-black/10 px-3 py-2.5">
                    <div>
                      <p className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[.12em] text-[#c5dbd1]">Tổng điểm tích lũy</p>
                      <p className="font-mono text-4xl font-bold leading-none tabular-nums text-[#ffe0a2]">{student.total_score ?? 0}</p>
                    </div>
                    <span className="whitespace-nowrap pb-1 text-xs font-semibold text-[#d3e4da]">ĐIỂM</span>
                  </div>
                  <div className="mt-4">
                    <p className="mb-2 whitespace-nowrap text-[10px] font-bold uppercase tracking-[.14em] text-[#c5dbd1]">6 dấu mốc hành trình</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {Array.from({ length: 6 }, (_, index) => index + 1).map((gameNumber) => {
                        const score = passportScores[gameNumber];
                        const completed = score !== undefined;
                        return (
                          <div key={gameNumber} className={`rounded-lg border px-2 py-2 ${completed ? "border-[#c9a653]/45 bg-[#d8b962]/10" : "border-white/10 bg-white/5"}`}>
                            <p className="whitespace-nowrap text-[10px] font-extrabold uppercase tracking-wide text-[#f0c77c]">TRÒ {gameNumber}</p>
                            <p className={`mt-0.5 whitespace-nowrap text-[10px] font-semibold ${completed ? "text-[#d8f0df]" : "text-[#9cb7aa]"}`}>
                              {completed ? `ĐÃ HOÀN THÀNH · ${score}/100` : "Chưa đóng dấu"}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={() => void refreshGames()} disabled={refreshing} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[#dce5dc] py-3 text-sm font-bold text-[#14594b] hover:bg-[#f7faf6] disabled:opacity-60">
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} /> Làm mới trạng thái
              </button>
              <p className="mt-3 text-center text-xs text-[#839087]">Phiên được giữ tối đa 30 phút kể từ lần hoạt động gần nhất.</p>
            </>
          )}
          {message && <p role="status" className="mt-4 rounded-xl bg-[#edf5ee] px-4 py-3 text-sm text-[#14594b]">{message}</p>}
        </div>

        <div className="space-y-5">
          {student ? (
            games.length ? games.map((game) => (
              scoreByGame[game.id] !== undefined || game.submitted_score !== null ? (
                <div key={game.id} className="rounded-[1.7rem] border border-[#d9e3dc] bg-white p-7 shadow-sm">
                  <div className="flex items-center gap-3 text-[#258168]"><CheckCircle2 size={26} /><h2 className="text-xl font-black">Đã ghi nhận bài làm</h2></div>
                  <p className="mt-3 text-sm text-[#61736b]">{game.name} · Điểm của bạn: <b className="text-[#14594b]">{scoreByGame[game.id] ?? game.submitted_score}/100</b></p>
                </div>
              ) : (
                <StudentQuiz key={game.id} game={game} studentId={student.id} serverOffset={serverOffset} onSubmitted={recordGameScore} />
              )
            )) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[1.7rem] border border-dashed border-[#cbd8cd] bg-white/70 p-8 text-center">
                <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e9f2ea] text-[#14594b]"><Clock3 size={26} /></span>
                <h2 className="text-xl font-black">Đang chờ trò chơi mở</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#78877f]">Khi Ban tổ chức bắt đầu thử thách, câu hỏi sẽ xuất hiện tại đây. Trang tự cập nhật trạng thái mỗi 10 giây.</p>
                <button onClick={() => void refreshGames()} className="mt-5 text-sm font-bold text-[#14594b] hover:underline">Cập nhật ngay <RefreshCw className="ml-1 inline" size={14} /></button>
              </div>
            )
          ) : (
            <div className="flex min-h-[300px] flex-col justify-between rounded-[1.7rem] border border-[#e1e6de] bg-[#fffefa] p-6 sm:p-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-[#e77b43]">Lộ trình trải nghiệm</p>
                <h2 className="mt-2 text-2xl font-black">Một hành trình.<br />Sáu góc nhìn.</h2>
                <div className="mt-5 grid grid-cols-2 gap-2 text-sm font-semibold text-[#53665e]">
                  {["Vùng nguyên liệu", "Nhà máy", "Kho vận", "Kênh bán online", "Kênh bán truyền thống", "Người tiêu dùng"].map((item, index) => (
                    <div key={item} className="flex items-center gap-2 rounded-xl bg-[#f3f5ef] px-3 py-2.5"><span className="text-[11px] font-black text-[#de7843]">0{index + 1}</span><span className="text-xs sm:text-sm">{item}</span></div>
                  ))}
                </div>
              </div>
              <Link href="/leaderboard" className="mt-6 inline-flex items-center gap-2 self-start text-sm font-bold text-[#14594b] hover:underline">Xem bảng xếp hạng <ArrowRight size={16} /></Link>
            </div>
          )}
        </div>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 py-8 text-xs text-[#839087]">
        <span>TRACE IT! · Kết nối hành trình, chạm tới tương lai.</span><Link href="/leaderboard" className="font-semibold hover:text-[#14594b]">Bảng xếp hạng <ArrowRight className="ml-1 inline" size={13} /></Link>
      </footer>
    </main>
  );
}

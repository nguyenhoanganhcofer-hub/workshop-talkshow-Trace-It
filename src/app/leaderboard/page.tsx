"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Crown, Medal, RefreshCw, Trophy } from "lucide-react";
import BrandLink from "../components/BrandLink";

type GameScores = Record<number, number>;
type LeaderboardStudent = {
  id: string;
  full_name: string;
  group_name: string;
  total_score: number;
  game_scores: GameScores;
};
type LeaderboardData = {
  games: { game_number: number; name: string }[];
  top_students: LeaderboardStudent[];
  top_students_by_game: Record<number, LeaderboardStudent[]>;
  groups: {
    group_name: string;
    member_count: number;
    total_score: number;
    game_scores: GameScores;
  }[];
};

const GROUP_COLORS = ["#d87644", "#367e69", "#d0a541", "#5276a4", "#956e9f", "#647a65"];
const GAME_NUMBERS = [1, 2, 3, 4, 5, 6];
const EMPTY_DATA: LeaderboardData = { games: [], top_students: [], top_students_by_game: {}, groups: [] };
const formatScore = (score: number) =>
  score.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

function ScoreTabs({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (gameNumber: number) => void;
  label: string;
}) {
  return (
    <div aria-label={label} className="flex flex-wrap gap-1.5">
      {[0, ...GAME_NUMBERS].map((gameNumber) => (
        <button
          key={gameNumber}
          type="button"
          aria-pressed={value === gameNumber}
          onClick={() => onChange(gameNumber)}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-colors sm:px-3 ${
            value === gameNumber
              ? "bg-[#14594b] text-white shadow-sm"
              : "bg-[#f0f3ed] text-[#53665c] hover:bg-[#e2e9e1]"
          }`}
        >
          {gameNumber === 0 ? "Chung cuộc" : `Trò ${gameNumber}`}
        </button>
      ))}
    </div>
  );
}

export default function LeaderboardPage() {
  const [data, setData] = useState<LeaderboardData>(EMPTY_DATA);
  const [groupView, setGroupView] = useState(0);
  const [studentView, setStudentView] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/leaderboard", { cache: "no-store" });
      const result = (await response.json()) as LeaderboardData & { error?: string };
      if (!response.ok) throw new Error(result.error || "Không thể tải bảng xếp hạng.");
      setData(result);
      setUpdatedAt(new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }));
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Không thể tải bảng xếp hạng.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), 10_000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const sortedGroups = useMemo(
    () => [...data.groups].sort((a, b) => {
      const aScore = groupView === 0 ? a.total_score : a.game_scores[groupView] ?? 0;
      const bScore = groupView === 0 ? b.total_score : b.game_scores[groupView] ?? 0;
      return bScore - aScore;
    }),
    [data.groups, groupView],
  );
  const sortedStudents = useMemo(
    () => studentView === 0
      ? data.top_students
      : data.top_students_by_game[studentView] ?? [],
    [data.top_students, studentView],
  );

  return (
    <main className="mx-auto min-h-screen max-w-[1800px] px-3 pb-5 text-[#172d26] sm:px-6 lg:px-8">
      <header className="flex items-center justify-between py-3 sm:py-4">
        <BrandLink />
        <Link href="/" className="rounded-full border border-[#d9e3dc] bg-white px-3 py-2 text-sm font-bold text-[#42584e] hover:bg-[#f5f8f3]">
          <ArrowLeft className="mr-1 inline" size={15} /> Trang chủ
        </Link>
      </header>

      <section className="relative overflow-hidden rounded-2xl bg-[#114d42] px-5 py-5 text-white sm:px-7 sm:py-6">
        <div className="grain pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[.2em] text-[#c6e0d0]">Trace It! · Bảng trực tiếp</p>
            <h1 className="mt-1 text-balance text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl md:text-6xl">BẢNG XẾP HẠNG<span className="text-[#f1a36e]">.</span></h1>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#74d49b] opacity-70" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-[#74d49b]" />
            </span>
            <div>
              <p className="text-xs font-black uppercase tracking-wider">Cập nhật trực tiếp</p>
              <p className="text-[11px] text-[#d2e3d9]">{updatedAt ? `${updatedAt} · mỗi 10 giây` : "Đang kết nối…"}</p>
            </div>
            <button onClick={() => void refresh()} aria-label="Làm mới bảng xếp hạng" className="rounded-full p-2 hover:bg-white/10">
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

      <section className="mt-4 grid items-start gap-4 xl:grid-cols-[1.65fr_1fr]">
        <article className="overflow-hidden rounded-2xl border border-[#dfe7df] bg-white shadow-[0_12px_35px_rgba(27,65,56,.07)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7ece5] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f2e8] text-[#367e69]"><Medal size={21} /></span>
              <div>
                <h2 className="text-balance text-2xl font-bold leading-snug sm:text-3xl">Tổng kết 6 vùng</h2>
                <p className="text-xs font-medium text-[#68786e]">Điểm trung bình mỗi thành viên · tổng cộng 6 trò</p>
              </div>
            </div>
            <p className="rounded-lg bg-[#edf4ed] px-3 py-1.5 text-sm font-black text-[#14594b]">
              {groupView === 0 ? "TỔNG KẾT CHUNG CUỘC" : `ĐANG XEM TRÒ ${groupView}`}
            </p>
          </div>
          <div className="px-4 pb-3 pt-4 sm:px-5">
            <ScoreTabs value={groupView} onChange={setGroupView} label="Chọn bảng điểm các vùng" />
          </div>
          <div className="overflow-x-auto px-3 pb-4 sm:px-4">
            <table className="w-full min-w-[790px] border-separate border-spacing-0 text-left">
              <thead>
                <tr className="text-[11px] font-black uppercase tracking-wide text-[#52645a] sm:text-xs">
                  <th className="whitespace-nowrap rounded-l-lg bg-[#f2f5f0] px-3 py-3">Tên vùng</th>
                  <th className="whitespace-nowrap bg-[#f2f5f0] px-2 py-3 text-center">Sĩ số</th>
                  {GAME_NUMBERS.map((number) => (
                    <th key={number} className={`px-2 py-3 text-center ${groupView === number ? "bg-[#dceee3] text-[#104e40]" : "bg-[#f2f5f0]"}`}>
                      <span className="whitespace-nowrap">Trò {number}</span>
                    </th>
                  ))}
                  <th className={`whitespace-nowrap rounded-r-lg px-3 py-3 text-right ${groupView === 0 ? "bg-[#dceee3] text-[#104e40]" : "bg-[#f2f5f0]"}`}>Tổng điểm</th>
                </tr>
              </thead>
              <tbody>
                {sortedGroups.map((group, index) => (
                  <tr key={group.group_name}>
                    <td className="border-b border-[#edf0eb] py-3 pl-2 pr-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg font-bold text-white xl:text-xl" style={{ backgroundColor: GROUP_COLORS[index] }}>{index + 1}</span>
                        <span className="whitespace-nowrap text-lg font-bold leading-tight xl:text-xl">{group.group_name}</span>
                      </div>
                    </td>
                    <td className="border-b border-[#edf0eb] px-2 py-3 text-center font-bold text-[#53665c]">{group.member_count}</td>
                    {GAME_NUMBERS.map((number) => (
                      <td key={number} className={`border-b border-[#edf0eb] px-2 py-3 text-center text-lg font-bold tabular-nums xl:text-xl ${groupView === number ? "bg-[#f2f8f3] text-[#14594b]" : "text-[#394d43]"}`}>
                        {formatScore(group.game_scores[number] ?? 0)}
                      </td>
                    ))}
                    <td className={`border-b border-[#edf0eb] px-3 py-3 text-right text-lg font-bold tabular-nums xl:text-xl ${groupView === 0 ? "bg-[#f2f8f3] text-[#14594b]" : "text-[#173e35]"}`}>
                      {formatScore(group.total_score)}
                    </td>
                  </tr>
                ))}
                {!sortedGroups.length && !loading && (
                  <tr><td colSpan={9} className="py-10 text-center font-semibold text-[#75837b]">Chưa có đội chơi.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="border-t border-[#e7ece5] bg-[#fafbf8] px-4 py-3 text-xs leading-5 text-[#52645a] sm:px-5">
            Điểm mỗi trò = tổng điểm thành viên ÷ sĩ số đã check-in; tổng điểm chung cuộc là tổng 6 điểm trung bình.
          </p>
        </article>

        <article className="overflow-hidden rounded-2xl border border-[#dfe7df] bg-white shadow-[0_12px_35px_rgba(27,65,56,.07)]">
          <div className="flex items-center justify-between gap-3 border-b border-[#e7ece5] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff0df] text-[#d57842]"><Trophy size={20} /></span>
              <div><h2 className="text-balance text-2xl font-bold leading-snug sm:text-3xl">Top 10 cá nhân</h2><p className="text-xs font-medium text-[#68786e]">{studentView === 0 ? "Điểm cộng dồn 6 trò" : `Điểm cao nhất · Trò ${studentView}`}</p></div>
            </div>
            <span className="shrink-0 rounded-full bg-[#f1f4ef] px-2.5 py-1 text-xs font-black text-[#52665a]">{sortedStudents.length}/10</span>
          </div>
          <div className="px-4 pb-3 pt-4 sm:px-5">
            <ScoreTabs value={studentView} onChange={setStudentView} label="Chọn bảng xếp hạng cá nhân" />
          </div>
          {loading && !sortedStudents.length ? (
            <div className="p-8 text-center text-sm font-semibold text-[#68786e]">Đang tải bảng điểm…</div>
          ) : !sortedStudents.length ? (
            <div className="p-8 text-center text-sm font-semibold text-[#68786e]">Chưa có sinh viên check-in.</div>
          ) : (
            <div className="divide-y divide-[#edf0eb] px-3 pb-2 sm:px-4">
              {sortedStudents.map((person, index) => {
                const score = studentView === 0 ? person.total_score : person.game_scores[studentView] ?? 0;
                return (
                  <div key={person.id} className={`flex items-center gap-2.5 px-1 py-2.5 ${index < 3 ? "bg-[#fffefa]" : ""}`}>
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold xl:text-xl ${index === 0 ? "bg-[#ffedc7] text-[#986711]" : index === 1 ? "bg-[#e9edef] text-[#52616a]" : index === 2 ? "bg-[#f5e4d7] text-[#925a31]" : "bg-[#f1f3ee] text-[#65746b]"}`}>
                      {index === 0 ? <Crown size={16} /> : index + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold">{person.full_name}</p>
                      <p className="truncate text-[11px] font-medium text-[#63756b]">{person.group_name}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xl font-bold tabular-nums text-[#14594b] xl:text-2xl">{formatScore(score)}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#68786e]">điểm</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs font-medium text-[#68786e]">
        <span>TRACE IT! · Từng dấu vết, một hành trình.</span>
        <Link href="/admin" className="font-bold hover:text-[#14594b]">Ban tổ chức</Link>
      </footer>
    </main>
  );
}

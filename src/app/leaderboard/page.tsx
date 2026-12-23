"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Crown, Medal, RefreshCw, Trophy } from "lucide-react";

type LeaderboardData = {
  top_students: { id: string; full_name: string; group_name: string; total_score: number }[];
  groups: { group_name: string; member_count: number; total_score: number }[];
};

const GROUP_COLORS = ["#d87644", "#367e69", "#d0a541", "#5276a4", "#956e9f", "#647a65"];

export default function LeaderboardPage() {
  const [data, setData] = useState<LeaderboardData>({ top_students: [], groups: [] });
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
      setUpdatedAt(new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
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

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 pb-10 sm:px-8 lg:px-12">
      <header className="flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2 font-black tracking-tight"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14594b] text-sm text-white">T!</span>TRACE IT<span className="text-[#e77b43]">.</span></Link>
        <Link href="/" className="rounded-full border border-[#d9e3dc] px-4 py-2 text-sm font-semibold text-[#52655d] hover:bg-white"><ArrowLeft className="mr-1 inline" size={15} /> Trang chủ</Link>
      </header>

      <section className="relative overflow-hidden rounded-[2rem] bg-[#114d42] px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="grain pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#c6e0d0]">The live leaderboard</p><h1 className="mt-2 text-4xl font-black tracking-[-.045em] sm:text-6xl">BẢNG XẾP HẠNG<span className="text-[#f1a36e]">.</span></h1><p className="mt-3 text-sm text-[#d2e3d9] sm:text-base">Mỗi điểm số là một dấu chân trên hành trình Trace It!</p></div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
            <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#74d49b] opacity-70"></span><span className="relative inline-flex h-3 w-3 rounded-full bg-[#74d49b]"></span></span>
            <div><p className="text-xs font-black uppercase tracking-[.15em]">Cập nhật trực tiếp</p><p className="mt-0.5 text-xs text-[#c9ded1]">{updatedAt ? `Cập nhật lúc ${updatedAt} · mỗi 10 giây` : "Đang kết nối…"}</p></div>
            <button onClick={() => void refresh()} aria-label="Làm mới bảng xếp hạng" className="ml-2 rounded-full p-2 hover:bg-white/10"><RefreshCw size={17} className={loading ? "animate-spin" : ""} /></button>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="mt-6 grid items-start gap-6 xl:grid-cols-[1.08fr_.92fr]">
        <article className="overflow-hidden rounded-[1.7rem] border border-[#e1e6de] bg-white shadow-[0_14px_45px_rgba(27,65,56,.05)]">
          <div className="flex items-center justify-between border-b border-[#e9ede6] px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0df] text-[#d57842]"><Trophy size={21} /></span><div><h2 className="text-lg font-black sm:text-xl">Top 10 cá nhân</h2><p className="text-xs text-[#75837b]">Tổng điểm qua tất cả trò chơi</p></div></div>
            <span className="rounded-full bg-[#f3f5ef] px-3 py-1 text-xs font-bold text-[#63766c]">{data.top_students.length} sinh viên</span>
          </div>
          {loading && !data.top_students.length ? <div className="p-8 text-center text-sm text-[#7d8981]">Đang tải bảng điểm…</div> : data.top_students.length === 0 ? <div className="p-9 text-center text-sm text-[#7d8981]">Chưa có sinh viên check-in.</div> : (
            <div className="divide-y divide-[#edf0eb]">
              {data.top_students.map((person, index) => (
                <div key={person.id} className={`flex items-center gap-3 px-5 py-3.5 sm:gap-4 sm:px-7 ${index < 3 ? "bg-[#fffefa]" : ""}`}>
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black ${index === 0 ? "bg-[#ffedc7] text-[#a8751f]" : index === 1 ? "bg-[#e9edef] text-[#61717b]" : index === 2 ? "bg-[#f5e4d7] text-[#a2653c]" : "bg-[#f1f3ee] text-[#78857d]"}`}>
                    {index === 0 ? <Crown size={17} /> : index + 1}
                  </div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold sm:text-base">{person.full_name}</p><p className="mt-0.5 truncate text-xs text-[#819087]">{person.group_name}</p></div>
                  <div className="text-right"><p className="text-lg font-black text-[#14594b] sm:text-xl">{person.total_score}</p><p className="text-[10px] font-bold uppercase tracking-wider text-[#86938b]">điểm</p></div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="overflow-hidden rounded-[1.7rem] border border-[#e1e6de] bg-white shadow-[0_14px_45px_rgba(27,65,56,.05)]">
          <div className="border-b border-[#e9ede6] px-5 py-5 sm:px-7"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f2e8] text-[#367e69]"><Medal size={22} /></span><div><h2 className="text-lg font-black sm:text-xl">Cuộc đua 6 đội</h2><p className="text-xs text-[#75837b]">Tổng điểm trung bình từng trò / thành viên</p></div></div></div>
          <div className="space-y-5 p-5 sm:p-7">
            {data.groups.map((group, index) => {
              const highest = Math.max(1, ...data.groups.map((item) => item.total_score));
              const width = Math.min(100, (group.total_score / highest) * 100);
              return (
                <div key={group.group_name}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black text-white" style={{ backgroundColor: GROUP_COLORS[index] }}>{index + 1}</span><div className="min-w-0"><p className="truncate text-sm font-bold">{group.group_name}</p><p className="text-[11px] text-[#839087]">{group.member_count} thành viên đã check-in</p></div></div>
                    <span className="shrink-0 text-lg font-black text-[#173e35]">{group.total_score}<small className="ml-1 text-[10px] font-semibold text-[#849188]">đ</small></span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#eff2eb]"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${width}%`, backgroundColor: GROUP_COLORS[index] }} /></div>
                </div>
              );
            })}
            {!data.groups.length && !loading && <p className="py-8 text-center text-sm text-[#7d8981]">Chưa có đội chơi.</p>}
          </div>
          <div className="border-t border-[#e9ede6] bg-[#fafbf8] px-5 py-4 text-xs leading-5 text-[#748178] sm:px-7">
            Điểm đội = tổng điểm thành viên trong từng trò ÷ tổng thành viên check-in; cộng điểm trung bình của 6 trò.
          </div>
        </article>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 py-7 text-xs text-[#839087]"><span>TRACE IT! · Từng dấu vết, một hành trình.</span><Link href="/admin" className="font-semibold hover:text-[#14594b]">Ban tổ chức</Link></footer>
    </main>
  );
}

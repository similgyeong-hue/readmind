"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  NotebookPen,
  Sparkles,
  ArrowRight,
  Star,
  CheckCircle2,
  Loader2,
  LogIn,
  BarChart3,
  PieChart as PieChartIcon,
  Calendar,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";

type BookStatus = "want_to_read" | "reading" | "completed";

interface BookRow {
  id: string;
  title: string;
  author: string;
  genre: string | null;
  status: BookStatus;
  completed_at: string | null;
  rating: number | null;
  created_at: string;
}

interface RecordRow {
  id: string;
  book_id: string;
  recorded_at: string;
  content: string;
  created_at: string;
  books: { title: string; author: string } | null;
}

interface ReaderProfileRow {
  id: string;
  record_count: number;
  created_at: string;
  profile_data: {
    overallSummary?: string;
    recurringKeywords?: string[];
  };
}

const STATUS_LABELS: Record<BookStatus, string> = {
  want_to_read: "읽고 싶은 책",
  reading: "읽는 중",
  completed: "완독",
};

const DONUT_COLORS = [
  "#C0674A",
  "#7C8F6B",
  "#D9A441",
  "#D9A5A0",
  "#6B4226",
  "#8A7261",
];

function InteractiveBarChart({
  data,
}: {
  data: { month: string; count: number }[];
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="space-y-3">
      <div className="flex h-44 items-end gap-2 sm:gap-3 pt-6">
        {data.map((item, idx) => {
          const heightPct = Math.round((item.count / maxCount) * 100);
          const isHovered = hoveredIndex === idx;
          return (
            <div
              key={item.month}
              className="relative flex flex-1 flex-col items-center gap-1.5 h-full justify-end group"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {isHovered && (
                <div className="absolute -top-2 z-10 rounded-md bg-foreground px-2 py-0.5 text-[11px] font-medium text-background shadow-sm whitespace-nowrap">
                  {item.month}: {item.count}권
                </div>
              )}
              <div className="w-full flex items-end justify-center h-full">
                <div
                  style={{ height: `${Math.max(heightPct, item.count > 0 ? 10 : 3)}%` }}
                  className={`w-full max-w-10 rounded-t-md transition-all duration-200 cursor-pointer ${
                    item.count === 0
                      ? "bg-muted"
                      : isHovered
                      ? "bg-primary scale-y-105"
                      : "bg-primary/75"
                  }`}
                />
              </div>
              <span className="text-[11px] text-muted-foreground">
                {item.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InteractiveDonutChart({
  data,
}: {
  data: { genre: string; count: number; percentage: number }[];
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = data.map((item, idx) => {
    const dashLength = (item.percentage / 100) * circumference;
    const segment = {
      ...item,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset: -cumulativeOffset,
    };
    cumulativeOffset += dashLength;
    return segment;
  });

  const activeItem =
    hoveredIndex !== null ? segments[hoveredIndex] : segments[0];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          {segments.map((seg, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <circle
                key={seg.genre}
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth={isHovered ? 22 : 18}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-xs text-muted-foreground truncate max-w-24">
            {activeItem?.genre}
          </span>
          <span className="text-lg font-semibold">
            {activeItem?.percentage}%
          </span>
          <span className="text-[11px] text-muted-foreground">
            {activeItem?.count}권
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg, idx) => (
          <div
            key={seg.genre}
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
              hoveredIndex === idx ? "bg-secondary" : "hover:bg-secondary/50"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate font-medium">{seg.genre}</span>
            </div>
            <span className="text-muted-foreground shrink-0 ml-2">
              {seg.count}권 ({seg.percentage}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [books, setBooks] = useState<BookRow[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [latestProfile, setLatestProfile] = useState<ReaderProfileRow | null>(
    null
  );
  const [isFetching, setIsFetching] = useState(true);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const fetchDashboardData = useCallback(async () => {
    if (!user) {
      setBooks([]);
      setRecords([]);
      setLatestProfile(null);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);

    const [booksRes, recordsRes, profileRes] = await Promise.all([
      supabase
        .from("books")
        .select(
          "id, title, author, genre, status, completed_at, rating, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("reading_records")
        .select("id, book_id, recorded_at, content, created_at, books(title, author)")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("reader_profiles")
        .select("id, record_count, created_at, profile_data")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    setBooks((booksRes.data as BookRow[]) ?? []);
    setRecords((recordsRes.data as unknown as RecordRow[]) ?? []);
    setLatestProfile((profileRes.data as ReaderProfileRow | null) ?? null);
    setIsFetching(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!authLoading) {
      void fetchDashboardData();
    }
  }, [authLoading, fetchDashboardData]);

  const stats = useMemo(() => {
    const totalBooks = books.length;
    const completedBooks = books.filter((b) => b.status === "completed");
    const totalRecords = records.length;

    const ratedBooks = books.filter((b) => b.rating !== null);
    const avgRating =
      ratedBooks.length > 0
        ? (
            ratedBooks.reduce((sum, b) => sum + (b.rating ?? 0), 0) /
            ratedBooks.length
          ).toFixed(1)
        : "-";

    return {
      totalBooks,
      completedCount: completedBooks.length,
      totalRecords,
      avgRating,
      ratedCount: ratedBooks.length,
    };
  }, [books, records]);

  const monthlyCompletedData = useMemo(() => {
    if (!now) return [];
    const months: { key: string; label: string; count: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}`;
      months.push({
        key,
        label: `${d.getMonth() + 1}월`,
        count: 0,
      });
    }

    for (const book of books) {
      if (book.status === "completed" && book.completed_at) {
        const key = book.completed_at.slice(0, 7);
        const target = months.find((m) => m.key === key);
        if (target) target.count += 1;
      }
    }

    return months.map((m) => ({ month: m.label, count: m.count }));
  }, [books, now]);

  const genreRatioData = useMemo(() => {
    if (books.length === 0) return [];
    const counts: Record<string, number> = {};
    for (const book of books) {
      const genre = book.genre?.trim() || "미분류";
      counts[genre] = (counts[genre] ?? 0) + 1;
    }

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: Math.round((count / books.length) * 100),
      }));
  }, [books]);

  const recentBooks = useMemo(() => books.slice(0, 4), [books]);
  const recentRecords = useMemo(() => records.slice(0, 3), [records]);

  if (!authLoading && !user) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            오늘의 책상
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            READMIND
          </h1>
        </div>
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <BookOpen className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">
                로그인하고 나만의 독서 통계를 확인해 보세요
              </p>
              <p className="text-sm text-muted-foreground">
                등록한 도서와 독서 기록을 바탕으로 나만의 서재 현황을 한눈에
                보여드립니다.
              </p>
            </div>
            <Link href="/login" className={buttonVariants({ size: "sm" })}>
              <LogIn className="mr-1.5 h-4 w-4" />
              로그인하러 가기
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const userName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    "독서가";

  return (
    <div className="space-y-8 animate-fade-up">
      <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-handwriting text-base text-[#8A7261]">
            {userName}님, 오늘은 어떤 책을 만나셨나요?
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl flex items-center gap-2">
            READMIND
            <span className="text-sm text-[#C0674A]">✦</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/library"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <BookOpen className="mr-1.5 h-4 w-4" />
            서재 보기
          </Link>
          <Link href="/records" className={buttonVariants({ size: "sm" })}>
            <NotebookPen className="mr-1.5 h-4 w-4" />
            기록 남기기
          </Link>
        </div>
      </section>

      {isFetching || authLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm">독서 통계를 불러오는 중입니다...</span>
        </div>
      ) : (
        <>
          {/* 1~4. Summary Metric Cards */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-t-[3px] border-t-[#6B4226] hover:-translate-y-1">
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-2 text-xs">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#6B4226]/10 text-[#6B4226] transition-transform duration-300 group-hover/card:-translate-y-0.5">
                    <BookOpen className="h-3.5 w-3.5" />
                  </span>
                  전체 등록 도서
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1">
                  {stats.totalBooks}권
                </CardTitle>
              </CardHeader>
            </Card>

            <Card className="border-t-[3px] border-t-[#C0674A] hover:-translate-y-1">
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-2 text-xs">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#C0674A]/15 text-[#C0674A] transition-transform duration-300 group-hover/card:-translate-y-0.5">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  완독한 도서
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1 text-[#C0674A]">
                  {stats.completedCount}권
                </CardTitle>
              </CardHeader>
            </Card>

            <Card className="border-t-[3px] border-t-[#7C8F6B] hover:-translate-y-1">
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-2 text-xs">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#7C8F6B]/15 text-[#7C8F6B] transition-transform duration-300 group-hover/card:-translate-y-0.5">
                    <NotebookPen className="h-3.5 w-3.5" />
                  </span>
                  전체 독서 기록
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1">
                  {stats.totalRecords}편
                </CardTitle>
              </CardHeader>
            </Card>

            <Card className="border-t-[3px] border-t-[#D9A441] hover:-translate-y-1">
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-2 text-xs">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#D9A441]/15 text-[#D9A441] transition-transform duration-300 group-hover/card:-translate-y-0.5">
                    <Star className="h-3.5 w-3.5" />
                  </span>
                  평균 별점
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1">
                  {stats.avgRating === "-" ? "-" : `${stats.avgRating}점`}
                </CardTitle>
              </CardHeader>
            </Card>
          </section>

          {/* 5~6. Interactive Charts */}
          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  월별 완독 도서 수
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats.completedCount === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    완독일이 기록된 도서가 아직 없습니다.
                  </p>
                ) : (
                  <InteractiveBarChart data={monthlyCompletedData} />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <PieChartIcon className="h-4 w-4 text-primary" />
                  장르별 도서 비율
                </CardTitle>
              </CardHeader>
              <CardContent>
                {genreRatioData.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    등록된 도서가 아직 없습니다.
                  </p>
                ) : (
                  <InteractiveDonutChart data={genreRatioData} />
                )}
              </CardContent>
            </Card>
          </section>

          {/* 7~8. Recent Books & Recent Records */}
          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base font-medium">최근 등록한 도서</CardTitle>
                <Link
                  href="/library"
                  className={
                    buttonVariants({ variant: "ghost", size: "sm" }) + " text-xs"
                  }
                >
                  전체 보기 <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentBooks.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    아직 등록된 도서가 없습니다.
                  </p>
                ) : (
                  recentBooks.map((book) => (
                    <div
                      key={book.id}
                      className="flex items-center justify-between rounded-xl border border-border/70 bg-background/60 px-4 py-3"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-medium text-sm truncate">
                          {book.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {book.author}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {STATUS_LABELS[book.status]}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base font-medium">
                  최근 작성한 독서 기록
                </CardTitle>
                <Link
                  href="/records"
                  className={
                    buttonVariants({ variant: "ghost", size: "sm" }) + " text-xs"
                  }
                >
                  전체 보기 <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentRecords.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    아직 작성된 독서 기록이 없습니다.
                  </p>
                ) : (
                  recentRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-border/70 bg-background/60 px-4 py-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary">
                          {rec.books?.title ?? "도서"}
                        </Badge>
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {rec.recorded_at}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {rec.content}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </section>

          {/* 9. Latest AI Reader Profile Summary */}
          <Card className="bg-gradient-to-br from-[#FCF9F3] to-[#F4ECE0] border-l-4 border-l-[#3E5C4A]">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <Sparkles className="h-4 w-4 text-[#3E5C4A]" />
                  가장 최근 AI 독서 성향 분석 요약
                </CardTitle>
                <CardDescription>
                  {latestProfile
                    ? `독서 기록 ${latestProfile.record_count}편 기반`
                    : "아직 생성된 분석이 없습니다."}
                </CardDescription>
              </div>
              <Link
                href="/analysis"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                분석 보러가기
              </Link>
            </CardHeader>
            <CardContent>
              {latestProfile?.profile_data?.overallSummary ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {latestProfile.profile_data.overallSummary}
                  </p>
                  {latestProfile.profile_data.recurringKeywords && (
                    <div className="flex flex-wrap gap-1.5">
                      {latestProfile.profile_data.recurringKeywords.map(
                        (kw, i) => (
                          <Badge key={kw + i} variant="secondary">
                            {kw}
                          </Badge>
                        )
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  독서 기록이 3편 이상 쌓이면 AI 독서 분석 페이지에서 종합 독서
                  성향 분석을 받아볼 수 있습니다.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

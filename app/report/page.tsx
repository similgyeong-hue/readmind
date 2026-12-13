"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Sparkles,
  Compass,
  BookOpen,
  Star,
  NotebookPen,
  Loader2,
  LogIn,
  PieChart as PieChartIcon,
  Calendar,
  Award,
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
  genre: string | null;
  status: BookStatus;
  completed_at: string | null;
  rating: number | null;
}

interface RecordRow {
  id: string;
  book_id: string;
  recorded_at: string;
}

interface QuoteRow {
  id: string;
}

interface ReaderProfileRow {
  id: string;
  record_count: number;
  created_at: string;
  profile_data: {
    overallSummary?: string;
    recurringKeywords?: string[];
    readingAndInterpretationTendency?: string;
    nextReadingSuggestions?: string;
  };
}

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
  unit,
}: {
  data: { label: string; count: number }[];
  unit: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="flex h-44 items-end gap-2 sm:gap-3 pt-6">
      {data.map((item, idx) => {
        const heightPct = Math.round((item.count / maxCount) * 100);
        const isHovered = hoveredIndex === idx;
        return (
          <div
            key={item.label}
            className="relative flex flex-1 flex-col items-center gap-1.5 h-full justify-end"
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {isHovered && (
              <div className="absolute -top-2 z-10 rounded-md bg-foreground px-2 py-0.5 text-[11px] font-medium text-background shadow-sm whitespace-nowrap">
                {item.label}: {item.count}
                {unit}
              </div>
            )}
            <div className="w-full flex items-end justify-center h-full">
              <div
                style={{
                  height: `${Math.max(heightPct, item.count > 0 ? 10 : 3)}%`,
                }}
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
              {item.label}
            </span>
          </div>
        );
      })}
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

export default function ReportPage() {
  const { user, isLoading: authLoading } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [books, setBooks] = useState<BookRow[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [quotesCount, setQuotesCount] = useState(0);
  const [latestProfile, setLatestProfile] = useState<ReaderProfileRow | null>(
    null
  );
  const [isFetching, setIsFetching] = useState(true);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const fetchReportData = useCallback(async () => {
    if (!user) {
      setBooks([]);
      setRecords([]);
      setQuotesCount(0);
      setLatestProfile(null);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);

    const [booksRes, recordsRes, quotesRes, profileRes] = await Promise.all([
      supabase
        .from("books")
        .select("id, title, genre, status, completed_at, rating")
        .eq("user_id", user.id),
      supabase
        .from("reading_records")
        .select("id, book_id, recorded_at")
        .eq("user_id", user.id),
      supabase
        .from("favorite_quotes")
        .select("id")
        .eq("user_id", user.id),
      supabase
        .from("reader_profiles")
        .select("id, record_count, created_at, profile_data")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    setBooks((booksRes.data as BookRow[]) ?? []);
    setRecords((recordsRes.data as RecordRow[]) ?? []);
    setQuotesCount(((quotesRes.data as QuoteRow[]) ?? []).length);
    setLatestProfile((profileRes.data as ReaderProfileRow | null) ?? null);
    setIsFetching(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!authLoading) {
      void fetchReportData();
    }
  }, [authLoading, fetchReportData]);

  const completedBooks = useMemo(
    () => books.filter((b) => b.status === "completed"),
    [books]
  );

  // 2. 연도별 완독 도서 수
  const yearlyCompletedData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const book of completedBooks) {
      if (book.completed_at) {
        const year = book.completed_at.slice(0, 4);
        counts[year] = (counts[year] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([year, count]) => ({ label: `${year}년`, count }));
  }, [completedBooks]);

  // 3. 월별 독서 활동 (최근 6개월 독서 기록 수)
  const monthlyActivityData = useMemo(() => {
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

    for (const rec of records) {
      const key = rec.recorded_at.slice(0, 7);
      const target = months.find((m) => m.key === key);
      if (target) target.count += 1;
    }

    return months.map((m) => ({ label: m.label, count: m.count }));
  }, [records, now]);

  // 4. 장르별 독서 비율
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

  // 5. 별점 분포
  const ratingDistribution = useMemo(() => {
    const rated = books.filter((b) => b.rating !== null);
    const totalRated = rated.length;
    return [5, 4, 3, 2, 1].map((score) => {
      const count = rated.filter((b) => b.rating === score).length;
      const pct = totalRated > 0 ? Math.round((count / totalRated) * 100) : 0;
      return { score, count, pct };
    });
  }, [books]);

  const ratedCount = useMemo(
    () => books.filter((b) => b.rating !== null).length,
    [books]
  );

  // 6. 독서 기록 작성 현황
  const recordStats = useMemo(() => {
    const uniqueBooksWithRecords = new Set(records.map((r) => r.book_id)).size;
    const avgPerBook =
      uniqueBooksWithRecords > 0
        ? (records.length / uniqueBooksWithRecords).toFixed(1)
        : "0";
    return {
      totalRecords: records.length,
      quotesCount,
      uniqueBooksWithRecords,
      avgPerBook,
    };
  }, [records, quotesCount]);

  if (!authLoading && !user) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            나만의 독서 아카이브 &amp; 취향 리포트
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            나의 독서 리포트
          </h1>
        </div>
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <BarChart3 className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">로그인이 필요합니다</p>
              <p className="text-sm text-muted-foreground">
                나만의 독서 리포트를 확인하려면 Google 계정으로 로그인해 주세요.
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

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            나만의 독서 아카이브 &amp; 취향 리포트
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            나의 독서 리포트
          </h1>
        </div>
        <Link href="/analysis" className={buttonVariants({ size: "sm" })}>
          <Sparkles className="mr-1.5 h-4 w-4" />
          AI 성향 분석 보기
        </Link>
      </section>

      {isFetching || authLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm">독서 리포트를 생성하는 중입니다...</span>
        </div>
      ) : (
        <>
          {/* 1 & 6. 누적 완독 도서 수 & 독서 기록 작성 현황 */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-t-2 border-t-[#B85D3B]">
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <Award className="h-3.5 w-3.5 text-[#B85D3B]" />
                  누적 완독 도서 수
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1 text-[#C0674A]">
                  {completedBooks.length}권
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <NotebookPen className="h-3.5 w-3.5 text-primary" />
                  작성한 독서 기록
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1">
                  {recordStats.totalRecords}편
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  도서당 평균 기록
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1">
                  {recordStats.avgPerBook}편
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="flex items-center gap-1.5 text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  저장한 인용문
                </CardDescription>
                <CardTitle className="font-serif text-3xl font-semibold pt-1">
                  {recordStats.quotesCount}개
                </CardTitle>
              </CardHeader>
            </Card>
          </section>

          {/* 2 & 3. 연도별 완독 도서 수 & 월별 독서 활동 */}
          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <Calendar className="h-4 w-4 text-primary" />
                  연도별 완독 도서 수
                </CardTitle>
              </CardHeader>
              <CardContent>
                {yearlyCompletedData.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    완독일이 기록된 도서가 아직 없습니다.
                  </p>
                ) : (
                  <InteractiveBarChart data={yearlyCompletedData} unit="권" />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  월별 독서 활동 (최근 6개월)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {records.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    작성된 독서 기록이 아직 없습니다.
                  </p>
                ) : (
                  <InteractiveBarChart data={monthlyActivityData} unit="편" />
                )}
              </CardContent>
            </Card>
          </section>

          {/* 4 & 5. 장르별 독서 비율 & 별점 분포 */}
          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <PieChartIcon className="h-4 w-4 text-primary" />
                  장르별 독서 비율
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

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium">
                  <Star className="h-4 w-4 text-primary" />
                  별점 분포
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ratedCount === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    별점이 등록된 도서가 아직 없습니다.
                  </p>
                ) : (
                  <div className="space-y-3 pt-2">
                    {ratingDistribution.map((item) => {
                      const isHovered = hoveredRating === item.score;
                      return (
                        <div
                          key={item.score}
                          onMouseEnter={() => setHoveredRating(item.score)}
                          onMouseLeave={() => setHoveredRating(null)}
                          className="flex items-center gap-3 text-xs cursor-pointer"
                        >
                          <span className="w-12 font-medium text-foreground shrink-0">
                            {item.score}점
                          </span>
                          <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                            <div
                              style={{ width: `${item.pct}%` }}
                              className={`h-full rounded-full transition-all duration-200 ${
                                isHovered ? "bg-primary" : "bg-primary/75"
                              }`}
                            />
                          </div>
                          <span className="w-16 text-right text-muted-foreground shrink-0">
                            {item.count}권 ({item.pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 7. 최근 AI 독서 성향 분석 결과 */}
          <Card className="bg-gradient-to-br from-[#FCF9F3] to-[#F4ECE0] border-l-4 border-l-[#3E5C4A]">
            <CardHeader>
              <div className="flex items-center gap-2 text-[#3E5C4A] text-xs font-medium">
                <Compass className="h-4 w-4" />
                최근 AI 독서 성향 분석 결과
              </div>
              <CardTitle className="text-lg pt-1">
                {latestProfile
                  ? `독서 기록 ${latestProfile.record_count}편 기반 분석`
                  : "아직 생성된 AI 독서 성향 분석이 없습니다"}
              </CardTitle>
              <CardDescription>
                {latestProfile
                  ? `분석 일시: ${new Date(
                      latestProfile.created_at
                    ).toLocaleDateString("ko-KR")}`
                  : "독서 기록이 3편 이상 쌓이면 AI 독서 분석 페이지에서 성향 분석을 실행할 수 있습니다."}
              </CardDescription>
            </CardHeader>
            {latestProfile && (
              <CardContent className="space-y-4">
                {latestProfile.profile_data.overallSummary && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {latestProfile.profile_data.overallSummary}
                  </p>
                )}
                {latestProfile.profile_data.nextReadingSuggestions && (
                  <div className="rounded-xl bg-secondary/60 p-4 space-y-1">
                    <p className="text-xs font-medium text-foreground">
                      다음 독서 방향 제안
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {latestProfile.profile_data.nextReadingSuggestions}
                    </p>
                  </div>
                )}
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
              </CardContent>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

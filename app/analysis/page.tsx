"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  BookOpen,
  Loader2,
  LogIn,
  History,
  Hash,
  Layers,
  Heart,
  FileText,
  Compass,
  Lightbulb,
  AlertCircle,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { MagnifierBookIllustration } from "@/components/bookstore-illustrations";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";

interface BookOption {
  id: string;
  title: string;
  author: string;
}

interface BookAnalysisPayload {
  topKeywords: string[];
  recurringThemes: { theme: string; description: string }[];
  emotionsAndImpressions: string;
  summary: string;
  readingTendency: string;
  comprehensiveInterpretation: string;
}

interface BookAnalysisRow {
  id: string;
  book_id: string;
  user_id: string;
  analysis: BookAnalysisPayload;
  created_at: string;
}

interface ReaderProfilePayload {
  recurringKeywords: string[];
  commonThemes: { theme: string; evidence: string }[];
  emotionalExpressions: string;
  readingAndInterpretationTendency: string;
  overallSummary: string;
  nextReadingSuggestions: string;
}

interface ReaderProfileRow {
  id: string;
  user_id: string;
  profile_data: ReaderProfilePayload;
  record_count: number;
  created_at: string;
}

function formatDateTime(iso: string) {
  const date = new Date(iso);
  return date.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AnalysisPage() {
  const { user, isLoading: authLoading } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [activeTab, setActiveTab] = useState<"book" | "profile">("book");

  const [books, setBooks] = useState<BookOption[]>([]);
  const [analyses, setAnalyses] = useState<BookAnalysisRow[]>([]);
  const [profiles, setProfiles] = useState<ReaderProfileRow[]>([]);
  const [recordCountsByBook, setRecordCountsByBook] = useState<
    Record<string, number>
  >({});
  const [totalRecordCount, setTotalRecordCount] = useState(0);
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>("");
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");

  const [isFetching, setIsFetching] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalyzingProfile, setIsAnalyzingProfile] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [profileErrorMessage, setProfileErrorMessage] = useState<string | null>(
    null
  );

  const fetchData = useCallback(async () => {
    if (!user) {
      setBooks([]);
      setAnalyses([]);
      setRecordCountsByBook({});
      setIsFetching(false);
      return;
    }

    setIsFetching(true);

    const [booksRes, analysesRes, recordsRes, profilesRes] = await Promise.all([
      supabase
        .from("books")
        .select("id, title, author")
        .eq("user_id", user.id)
        .order("title", { ascending: true }),
      supabase
        .from("book_analyses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("reading_records")
        .select("book_id")
        .eq("user_id", user.id),
      supabase
        .from("reader_profiles")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    const loadedBooks = (booksRes.data as BookOption[]) ?? [];
    const loadedAnalyses = (analysesRes.data as BookAnalysisRow[]) ?? [];
    const loadedProfiles = (profilesRes.data as ReaderProfileRow[]) ?? [];

    const counts: Record<string, number> = {};
    const recordRows = recordsRes.data ?? [];
    for (const row of recordRows) {
      const bId = (row as { book_id: string }).book_id;
      counts[bId] = (counts[bId] ?? 0) + 1;
    }

    setBooks(loadedBooks);
    setAnalyses(loadedAnalyses);
    setProfiles(loadedProfiles);
    setRecordCountsByBook(counts);
    setTotalRecordCount(recordRows.length);

    if (loadedBooks.length > 0) {
      setSelectedBookId((prev) =>
        prev && loadedBooks.some((b) => b.id === prev) ? prev : loadedBooks[0].id
      );
    }
    if (loadedProfiles.length > 0) {
      setSelectedProfileId((prev) =>
        prev && loadedProfiles.some((p) => p.id === prev)
          ? prev
          : loadedProfiles[0].id
      );
    }

    setIsFetching(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!authLoading) {
      void fetchData();
    }
  }, [authLoading, fetchData]);

  const bookAnalyses = useMemo(() => {
    if (!selectedBookId) return [];
    return analyses.filter((a) => a.book_id === selectedBookId);
  }, [analyses, selectedBookId]);

  useEffect(() => {
    if (bookAnalyses.length > 0) {
      setSelectedAnalysisId((prev) =>
        prev && bookAnalyses.some((a) => a.id === prev)
          ? prev
          : bookAnalyses[0].id
      );
    } else {
      setSelectedAnalysisId("");
    }
  }, [bookAnalyses]);

  const activeAnalysis = useMemo(() => {
    return bookAnalyses.find((a) => a.id === selectedAnalysisId) ?? null;
  }, [bookAnalyses, selectedAnalysisId]);

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === selectedProfileId) ?? null;
  }, [profiles, selectedProfileId]);

  const handleAnalyzeProfile = async () => {
    setIsAnalyzingProfile(true);
    setProfileErrorMessage(null);

    try {
      const response = await fetch("/api/analysis/profile", {
        method: "POST",
      });

      const data = (await response.json()) as {
        profile?: ReaderProfileRow;
        error?: string;
      };

      if (!response.ok || !data.profile) {
        setProfileErrorMessage(
          data.error ?? "종합 독서 성향 분석 중 오류가 발생했습니다."
        );
        setIsAnalyzingProfile(false);
        return;
      }

      setProfiles((prev) => [data.profile!, ...prev]);
      setSelectedProfileId(data.profile.id);
    } catch (err) {
      setProfileErrorMessage(
        err instanceof Error ? err.message : "네트워크 오류가 발생했습니다."
      );
    } finally {
      setIsAnalyzingProfile(false);
    }
  };

  const selectedBookRecordCount = selectedBookId
    ? recordCountsByBook[selectedBookId] ?? 0
    : 0;

  const handleAnalyze = async () => {
    if (!selectedBookId) return;
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/analysis/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId: selectedBookId }),
      });

      const data = (await response.json()) as {
        analysis?: BookAnalysisRow;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        setErrorMessage(
          data.error ?? "AI 분석을 실행하는 중 오류가 발생했습니다."
        );
        setIsAnalyzing(false);
        return;
      }

      setAnalyses((prev) => [data.analysis!, ...prev]);
      setSelectedAnalysisId(data.analysis.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "네트워크 오류가 발생했습니다."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">
            내가 남긴 기록을 바탕으로 책의 맥락과 질문을 함께 살펴봅니다
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            AI 독서 분석
          </h1>
        </div>
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <Sparkles className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">로그인이 필요합니다</p>
              <p className="text-sm text-muted-foreground">
                도서별 AI 독서 분석을 이용하려면 Google 계정으로 로그인해
                주세요.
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
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            내가 남긴 기록을 바탕으로 책의 맥락과 질문을 함께 살펴봅니다
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            AI 독서 분석
          </h1>
        </div>

        {activeTab === "book" ? (
          <Button
            size="sm"
            onClick={() => void handleAnalyze()}
            disabled={
              isAnalyzing ||
              isFetching ||
              !selectedBookId ||
              selectedBookRecordCount === 0
            }
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                분석 중...
              </>
            ) : (
              <>
                <Sparkles className="mr-1.5 h-4 w-4" />
                {bookAnalyses.length > 0 ? "다시 분석" : "분석 시작"}
              </>
            )}
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={() => void handleAnalyzeProfile()}
            disabled={isAnalyzingProfile || isFetching || totalRecordCount < 3}
          >
            {isAnalyzingProfile ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                분석 중...
              </>
            ) : (
              <>
                <Sparkles className="mr-1.5 h-4 w-4" />
                {profiles.length > 0 ? "다시 분석" : "종합 성향 분석 시작"}
              </>
            )}
          </Button>
        )}
      </section>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-3">
        <Button
          variant={activeTab === "book" ? "default" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("book")}
        >
          <BookOpen className="mr-1.5 h-4 w-4" />
          개별 도서 분석
        </Button>
        <Button
          variant={activeTab === "profile" ? "default" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("profile")}
        >
          <Compass className="mr-1.5 h-4 w-4" />
          종합 독서 성향 분석
        </Button>
      </div>

      {isFetching || authLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm">분석 데이터를 불러오는 중입니다...</span>
        </div>
      ) : activeTab === "profile" ? (
        totalRecordCount < 3 ? (
          <Card className="border-border/80 shadow-xs">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
              <Compass className="h-10 w-10 text-muted-foreground/60" />
              <div className="space-y-1">
                <p className="font-medium">
                  독서 기록이 3개 이상일 때 종합 성향 분석이 가능합니다
                </p>
                <p className="text-sm text-muted-foreground">
                  현재 작성된 독서 기록은 {totalRecordCount}편입니다. 기록을 더
                  남긴 뒤 다시 확인해 주세요.
                </p>
              </div>
              <Link href="/records" className={buttonVariants({ size: "sm" })}>
                독서 기록 작성하기
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {profileErrorMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{profileErrorMessage}</span>
              </div>
            )}

            {profiles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <History className="h-3.5 w-3.5" />
                  성향 분석 이력 ({profiles.length})
                </span>
                {profiles.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedProfileId(item.id)}
                    className="cursor-pointer"
                  >
                    <Badge
                      variant={
                        item.id === selectedProfileId ? "default" : "secondary"
                      }
                    >
                      {idx === 0 ? "최신 · " : ""}
                      {formatDateTime(item.created_at)} ({item.record_count}편)
                    </Badge>
                  </button>
                ))}
              </div>
            )}

            {!activeProfile ? (
              <Card className="border-border/80 shadow-xs">
                <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-2">
                  <Compass className="h-10 w-10 text-muted-foreground/60" />
                  <p className="font-medium">
                    아직 생성된 종합 독서 성향 분석이 없습니다
                  </p>
                  <p className="text-sm text-muted-foreground">
                    우측 상단의 &lsquo;종합 성향 분석 시작&rsquo; 버튼을 눌러
                    지금까지의 독서 여정을 정리해 보세요.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>
                    분석 일시: {formatDateTime(activeProfile.created_at)}
                  </span>
                  <span>·</span>
                  <span>
                    분석에 사용된 독서 기록: {activeProfile.record_count}편
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="border-border/80 shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Hash className="h-4 w-4 text-primary" />
                        반복적으로 등장하는 주요 키워드
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-1.5">
                      {activeProfile.profile_data.recurringKeywords.map(
                        (kw, i) => (
                          <Badge key={kw + i} variant="secondary">
                            {kw}
                          </Badge>
                        )
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-border/80 shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="h-4 w-4 text-primary" />
                        공통적으로 관심을 보이는 주제
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {activeProfile.profile_data.commonThemes.map((item, i) => (
                        <div
                          key={item.theme + i}
                          className="rounded-lg bg-secondary/50 p-3 space-y-1"
                        >
                          <p className="text-sm font-medium">{item.theme}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {item.evidence}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="border-border/80 shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Heart className="h-4 w-4 text-primary" />
                        독서 기록에 나타나는 감정 표현
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {activeProfile.profile_data.emotionalExpressions}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-border/80 shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Compass className="h-4 w-4 text-primary" />
                        독서 및 해석 경향
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {
                          activeProfile.profile_data
                            .readingAndInterpretationTendency
                        }
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-border/80 shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="h-4 w-4 text-primary" />
                        전체 독서 기록 요약
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {activeProfile.profile_data.overallSummary}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-border/80 shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Lightbulb className="h-4 w-4 text-primary" />
                        다음 독서 방향 제안
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {activeProfile.profile_data.nextReadingSuggestions}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </>
        )
      ) : books.length === 0 ? (
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <BookOpen className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">내 서재에 등록된 도서가 없습니다</p>
              <p className="text-sm text-muted-foreground">
                AI 독서 분석을 시작하려면 먼저 내 서재에 책을 등록하고 독서
                기록을 작성해 주세요.
              </p>
            </div>
            <Link href="/library" className={buttonVariants({ size: "sm" })}>
              내 서재로 이동
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Book Selector & Record Status */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
              <select
                value={selectedBookId}
                onChange={(e) => {
                  setSelectedBookId(e.target.value);
                  setErrorMessage(null);
                }}
                aria-label="분석할 도서 선택"
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} ({book.author}) — 기록{" "}
                    {recordCountsByBook[book.id] ?? 0}편
                  </option>
                ))}
              </select>
            </div>

            {selectedBookRecordCount === 0 && (
              <p className="text-xs text-muted-foreground">
                이 도서에 작성된 독서 기록이 없어 분석을 실행할 수 없습니다.{" "}
                <Link
                  href="/records"
                  className="text-primary underline underline-offset-2"
                >
                  독서 기록 작성하기
                </Link>
              </p>
            )}
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Analysis History Selector */}
          {bookAnalyses.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <History className="h-3.5 w-3.5" />
                분석 이력 ({bookAnalyses.length})
              </span>
              {bookAnalyses.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedAnalysisId(item.id)}
                  className="cursor-pointer"
                >
                  <Badge
                    variant={
                      item.id === selectedAnalysisId ? "default" : "secondary"
                    }
                  >
                    {idx === 0 ? "최신 · " : ""}
                    {formatDateTime(item.created_at)}
                  </Badge>
                </button>
              ))}
            </div>
          )}

          {/* Analysis Result or Empty State */}
          {!activeAnalysis ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
                <MagnifierBookIllustration className="h-24 w-24" />
                <p className="font-handwriting text-xl text-[#4A3426]">
                  아직 분석된 노트가 없어요. AI와 함께 살펴볼까요?
                </p>
                <p className="text-xs text-muted-foreground">
                  {selectedBookRecordCount > 0
                    ? "우측 상단의 '분석 시작' 버튼을 눌러 AI 독서 분석을 받아보세요."
                    : "먼저 독서 기록을 1편 이상 작성한 뒤 분석을 시작할 수 있습니다."}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {/* 1. 주요 키워드 TOP 10 */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-medium">
                    <Hash className="h-4 w-4 text-primary" />
                    주요 키워드 TOP 10
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {activeAnalysis.analysis.topKeywords.map((keyword, i) => (
                    <Badge
                      key={keyword + i}
                      variant={i < 3 ? "default" : "secondary"}
                      className={
                        i < 3
                          ? "bg-[#C0674A] text-white hover:bg-[#A34E2E] transition-all duration-200 hover:-rotate-2 hover:scale-105 cursor-default"
                          : "transition-all duration-200 hover:bg-[#E7DCCB] hover:rotate-2 hover:scale-105 cursor-default"
                      }
                    >
                      {i + 1}. {keyword}
                    </Badge>
                  ))}
                </CardContent>
              </Card>

              {/* 2. 반복적으로 등장하는 주요 주제 */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-medium">
                    <Layers className="h-4 w-4 text-primary" />
                    반복적으로 등장하는 주요 주제
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {activeAnalysis.analysis.recurringThemes.map((item, i) => (
                    <div
                      key={item.theme + i}
                      className="rounded-lg bg-secondary/50 p-3 space-y-1 transition-colors duration-200 hover:bg-secondary/80"
                    >
                      <p className="text-sm font-medium">{item.theme}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* 3. 감정 및 인상 분석 */}
              <Card className="border-border/80 shadow-xs">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Heart className="h-4 w-4 text-primary" />
                    독서 기록에 나타난 감정 및 인상
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {activeAnalysis.analysis.emotionsAndImpressions}
                  </p>
                </CardContent>
              </Card>

              {/* 4. 독서 감상 내용 요약 */}
              <Card className="border-border/80 shadow-xs">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-4 w-4 text-primary" />
                    독서 감상 내용 요약
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {activeAnalysis.analysis.summary}
                  </p>
                </CardContent>
              </Card>

              {/* 5. 사용자의 해석 및 감상 경향 */}
              <Card className="border-border/80 shadow-xs">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Compass className="h-4 w-4 text-primary" />
                    사용자의 해석 및 감상 경향
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {activeAnalysis.analysis.readingTendency}
                  </p>
                </CardContent>
              </Card>

              {/* 6. AI 종합 해석 */}
              <Card className="bg-gradient-to-br from-[#FFFDF7] to-[#F5EBD8] border-[#D9A441]/60 border-l-4 border-l-[#D9A441]">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-medium">
                    <Lightbulb className="h-4 w-4 text-[#D9A441]" />
                    AI 종합 해석
                    <span className="text-xs text-[#D9A441]">✦</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {activeAnalysis.analysis.comprehensiveInterpretation}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}

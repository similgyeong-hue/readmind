"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Calendar,
  Pencil,
  Trash2,
  Loader2,
  LogIn,
  NotebookPen,
  ArrowUpDown,
  BookOpen,
  Quote,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SleepingBookIllustration } from "@/components/bookstore-illustrations";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";

interface BookOption {
  id: string;
  title: string;
  author: string;
}

interface ReadingRecord {
  id: string;
  book_id: string;
  user_id: string;
  recorded_at: string;
  content: string;
  created_at: string;
  updated_at: string;
  books: BookOption | null;
}

interface RecordFormState {
  book_id: string;
  recorded_at: string;
  content: string;
}

interface FavoriteQuote {
  id: string;
  book_id: string;
  reading_record_id: string | null;
  user_id: string;
  quote: string;
  reason: string | null;
  created_at: string;
  books: BookOption | null;
  reading_records: { id: string; recorded_at: string } | null;
}

interface QuoteFormState {
  book_id: string;
  reading_record_id: string;
  quote: string;
  reason: string;
}

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export default function RecordsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [records, setRecords] = useState<ReadingRecord[]>([]);
  const [quotes, setQuotes] = useState<FavoriteQuote[]>([]);
  const [books, setBooks] = useState<BookOption[]>([]);
  const [isFetching, setIsFetching] = useState(true);

  const [activeTab, setActiveTab] = useState<"records" | "quotes">("records");
  const [selectedBookId, setSelectedBookId] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ReadingRecord | null>(null);
  const [form, setForm] = useState<RecordFormState>({
    book_id: "",
    recorded_at: "",
    content: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<FavoriteQuote | null>(null);
  const [quoteForm, setQuoteForm] = useState<QuoteFormState>({
    book_id: "",
    reading_record_id: "",
    quote: "",
    reason: "",
  });
  const [isSavingQuote, setIsSavingQuote] = useState(false);
  const [quoteErrorMessage, setQuoteErrorMessage] = useState<string | null>(
    null
  );

  const fetchData = useCallback(async () => {
    if (!user) {
      setRecords([]);
      setQuotes([]);
      setBooks([]);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);

    const [booksRes, recordsRes, quotesRes] = await Promise.all([
      supabase
        .from("books")
        .select("id, title, author")
        .eq("user_id", user.id)
        .order("title", { ascending: true }),
      supabase
        .from("reading_records")
        .select("*, books(id, title, author)")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("favorite_quotes")
        .select("*, books(id, title, author), reading_records(id, recorded_at)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    if (booksRes.error) {
      console.error("Failed to fetch books:", booksRes.error.message);
    } else {
      setBooks((booksRes.data as BookOption[]) ?? []);
    }

    if (recordsRes.error) {
      console.error("Failed to fetch reading records:", recordsRes.error.message);
    } else {
      setRecords((recordsRes.data as ReadingRecord[]) ?? []);
    }

    if (quotesRes.error) {
      console.error("Failed to fetch favorite quotes:", quotesRes.error.message);
    } else {
      setQuotes((quotesRes.data as FavoriteQuote[]) ?? []);
    }

    setIsFetching(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!authLoading) {
      void fetchData();
    }
  }, [authLoading, fetchData]);

  const openCreateDialog = () => {
    setEditingRecord(null);
    setForm({
      book_id: books[0]?.id ?? "",
      recorded_at: getTodayDateString(),
      content: "",
    });
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const openEditDialog = (record: ReadingRecord) => {
    setEditingRecord(record);
    setForm({
      book_id: record.book_id,
      recorded_at: record.recorded_at,
      content: record.content,
    });
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const trimmedContent = form.content.trim();
    if (!form.book_id) {
      setErrorMessage("연결할 도서를 선택해 주세요.");
      return;
    }
    if (!form.recorded_at) {
      setErrorMessage("기록 날짜를 선택해 주세요.");
      return;
    }
    if (!trimmedContent) {
      setErrorMessage("독서 감상 및 생각을 입력해 주세요.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    const payload = {
      user_id: user.id,
      book_id: form.book_id,
      recorded_at: form.recorded_at,
      content: trimmedContent,
    };

    if (editingRecord) {
      const { data, error } = await supabase
        .from("reading_records")
        .update(payload)
        .eq("id", editingRecord.id)
        .eq("user_id", user.id)
        .select("*, books(id, title, author)")
        .single();

      if (error) {
        setErrorMessage("독서 기록 수정 중 오류가 발생했습니다: " + error.message);
        setIsSaving(false);
        return;
      }

      setRecords((prev) =>
        prev.map((r) =>
          r.id === editingRecord.id ? (data as ReadingRecord) : r
        )
      );
    } else {
      const { data, error } = await supabase
        .from("reading_records")
        .insert(payload)
        .select("*, books(id, title, author)")
        .single();

      if (error) {
        setErrorMessage("독서 기록 작성 중 오류가 발생했습니다: " + error.message);
        setIsSaving(false);
        return;
      }

      setRecords((prev) => [data as ReadingRecord, ...prev]);
    }

    setIsSaving(false);
    setDialogOpen(false);
  };

  const handleDelete = async (record: ReadingRecord) => {
    if (!user) return;
    const confirmed = window.confirm("이 독서 기록을 삭제하시겠습니까?");
    if (!confirmed) return;

    const { error } = await supabase
      .from("reading_records")
      .delete()
      .eq("id", record.id)
      .eq("user_id", user.id);

    if (error) {
      alert("독서 기록 삭제 중 오류가 발생했습니다: " + error.message);
      return;
    }

    setRecords((prev) => prev.filter((r) => r.id !== record.id));
  };

  const openCreateQuoteDialog = () => {
    setEditingQuote(null);
    setQuoteForm({
      book_id: books[0]?.id ?? "",
      reading_record_id: "",
      quote: "",
      reason: "",
    });
    setQuoteErrorMessage(null);
    setQuoteDialogOpen(true);
  };

  const openEditQuoteDialog = (item: FavoriteQuote) => {
    setEditingQuote(item);
    setQuoteForm({
      book_id: item.book_id,
      reading_record_id: item.reading_record_id ?? "",
      quote: item.quote,
      reason: item.reason ?? "",
    });
    setQuoteErrorMessage(null);
    setQuoteDialogOpen(true);
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const trimmedQuote = quoteForm.quote.trim();
    if (!quoteForm.book_id) {
      setQuoteErrorMessage("연결할 도서를 선택해 주세요.");
      return;
    }
    if (!trimmedQuote) {
      setQuoteErrorMessage("인용문 내용을 입력해 주세요.");
      return;
    }

    setIsSavingQuote(true);
    setQuoteErrorMessage(null);

    const payload = {
      user_id: user.id,
      book_id: quoteForm.book_id,
      reading_record_id: quoteForm.reading_record_id || null,
      quote: trimmedQuote,
      reason: quoteForm.reason.trim() || null,
    };

    if (editingQuote) {
      const { data, error } = await supabase
        .from("favorite_quotes")
        .update(payload)
        .eq("id", editingQuote.id)
        .eq("user_id", user.id)
        .select("*, books(id, title, author), reading_records(id, recorded_at)")
        .single();

      if (error) {
        setQuoteErrorMessage("인용문 수정 중 오류가 발생했습니다: " + error.message);
        setIsSavingQuote(false);
        return;
      }

      setQuotes((prev) =>
        prev.map((q) =>
          q.id === editingQuote.id ? (data as FavoriteQuote) : q
        )
      );
    } else {
      const { data, error } = await supabase
        .from("favorite_quotes")
        .insert(payload)
        .select("*, books(id, title, author), reading_records(id, recorded_at)")
        .single();

      if (error) {
        setQuoteErrorMessage("인용문 등록 중 오류가 발생했습니다: " + error.message);
        setIsSavingQuote(false);
        return;
      }

      setQuotes((prev) => [data as FavoriteQuote, ...prev]);
    }

    setIsSavingQuote(false);
    setQuoteDialogOpen(false);
  };

  const handleQuoteDelete = async (item: FavoriteQuote) => {
    if (!user) return;
    const confirmed = window.confirm("이 인상 깊은 문장을 삭제하시겠습니까?");
    if (!confirmed) return;

    const { error } = await supabase
      .from("favorite_quotes")
      .delete()
      .eq("id", item.id)
      .eq("user_id", user.id);

    if (error) {
      alert("인용문 삭제 중 오류가 발생했습니다: " + error.message);
      return;
    }

    setQuotes((prev) => prev.filter((q) => q.id !== item.id));
  };

  const filteredQuotes = useMemo(() => {
    if (selectedBookId === "all") return quotes;
    return quotes.filter((q) => q.book_id === selectedBookId);
  }, [quotes, selectedBookId]);

  const recordsForSelectedQuoteBook = useMemo(() => {
    if (!quoteForm.book_id) return [];
    return records.filter((r) => r.book_id === quoteForm.book_id);
  }, [records, quoteForm.book_id]);

  const filteredAndSortedRecords = useMemo(() => {
    const filtered =
      selectedBookId === "all"
        ? records
        : records.filter((r) => r.book_id === selectedBookId);

    return [...filtered].sort((a, b) => {
      const dateCompare = a.recorded_at.localeCompare(b.recorded_at);
      if (dateCompare !== 0) {
        return sortOrder === "desc" ? -dateCompare : dateCompare;
      }
      return sortOrder === "desc"
        ? b.created_at.localeCompare(a.created_at)
        : a.created_at.localeCompare(b.created_at);
    });
  }, [records, selectedBookId, sortOrder]);

  if (!authLoading && !user) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">
            책을 읽으며 스쳐간 생각과 문장을 차분히 적어둡니다
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            독서 기록
          </h1>
        </div>
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <NotebookPen className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">로그인이 필요합니다</p>
              <p className="text-sm text-muted-foreground">
                독서 기록을 작성하고 관리하려면 Google 계정으로 로그인해 주세요.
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
            책을 읽으며 스쳐간 생각과 문장을 차분히 적어둡니다
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            독서 기록
          </h1>
        </div>
        <Button
          size="sm"
          onClick={
            activeTab === "records" ? openCreateDialog : openCreateQuoteDialog
          }
          disabled={books.length === 0}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          {activeTab === "records" ? "독서 기록 작성" : "인용문 등록"}
        </Button>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-3">
        <Button
          variant={activeTab === "records" ? "default" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("records")}
        >
          <NotebookPen className="mr-1.5 h-4 w-4" />
          독서 기록 ({records.length})
        </Button>
        <Button
          variant={activeTab === "quotes" ? "default" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("quotes")}
        >
          <Quote className="mr-1.5 h-4 w-4" />
          인상 깊은 문장 ({quotes.length})
        </Button>
      </div>

      {/* Book Filter & Date Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            aria-label="도서별 필터"
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">전체 도서 ({records.length})</option>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title} ({book.author})
              </option>
            ))}
          </select>
        </div>

        {activeTab === "records" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
            }
          >
            <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" />
            {sortOrder === "desc" ? "최신 날짜순" : "오래된 날짜순"}
          </Button>
        )}
      </div>

      {/* Records List */}
      {isFetching || authLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm">독서 기록을 불러오는 중입니다...</span>
        </div>
      ) : books.length === 0 ? (
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <BookOpen className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">내 서재에 등록된 도서가 없습니다</p>
              <p className="text-sm text-muted-foreground">
                독서 기록을 작성하려면 먼저 내 서재에 책을 등록해 주세요.
              </p>
            </div>
            <Link href="/library" className={buttonVariants({ size: "sm" })}>
              내 서재로 이동
            </Link>
          </CardContent>
        </Card>
      ) : activeTab === "records" ? (
        filteredAndSortedRecords.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <SleepingBookIllustration className="h-24 w-24" />
              <p className="font-handwriting text-xl text-[#4A3426]">
                아직 노트가 비어 있어요. 첫 감상을 남겨볼까요?
              </p>
              <p className="text-xs text-muted-foreground">
                우측 상단의 &lsquo;독서 기록 작성&rsquo; 버튼을 눌러 시작해
                보세요.
              </p>
            </CardContent>
          </Card>
        ) : (
          <section className="space-y-4">
            {filteredAndSortedRecords.map((record) => (
              <Card key={record.id} className="border-border/80 shadow-xs">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {record.books?.title ?? "알 수 없는 도서"}
                      </Badge>
                      {record.books?.author && (
                        <span className="text-xs text-muted-foreground">
                          {record.books.author}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="flex items-center gap-1 rounded-md border border-[#D9C4A7] bg-[#F3E9D8]/80 px-2 py-0.5 text-[11px] font-mono text-[#6B4226] mr-1">
                        <Calendar className="h-3 w-3" />
                        {record.recorded_at}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => openEditDialog(record)}
                        aria-label="독서 기록 수정"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => void handleDelete(record)}
                        aria-label="독서 기록 삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="text-base font-normal pt-2 leading-relaxed whitespace-pre-wrap">
                    {record.content}
                  </CardTitle>
                </CardHeader>
              </Card>
            ))}
          </section>
        )
      ) : filteredQuotes.length === 0 ? (
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-2">
            <Quote className="h-10 w-10 text-muted-foreground/60" />
            <p className="font-medium">아직 저장된 인상 깊은 문장이 없습니다</p>
            <p className="text-sm text-muted-foreground">
              우측 상단의 &lsquo;인용문 등록&rsquo; 버튼을 눌러 마음에 남은
              문장을 간직해 보세요.
            </p>
          </CardContent>
        </Card>
      ) : (
        <section className="space-y-4">
          {filteredQuotes.map((item) => (
            <Card key={item.id} className="border-border/80 shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {item.books?.title ?? "알 수 없는 도서"}
                    </Badge>
                    {item.reading_records?.recorded_at && (
                      <span className="text-xs text-muted-foreground">
                        기록일 {item.reading_records.recorded_at}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      onClick={() => openEditQuoteDialog(item)}
                      aria-label="인용문 수정"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => void handleQuoteDelete(item)}
                      aria-label="인용문 삭제"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="rounded-r-xl border-l-4 border-l-[#B85D3B] bg-[#FBF6EE] px-4 py-3.5 mt-2 flex gap-2.5">
                  <Quote className="h-4 w-4 shrink-0 text-[#B85D3B] mt-1" />
                  <p className="font-serif text-base font-medium leading-relaxed whitespace-pre-wrap">
                    {item.quote}
                  </p>
                </div>
              </CardHeader>
              {item.reason && (
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    <span className="font-medium text-foreground/80 mr-1.5">
                      인상 깊었던 이유:
                    </span>
                    {item.reason}
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </section>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRecord ? "독서 기록 수정" : "독서 기록 작성"}
            </DialogTitle>
            <DialogDescription>
              내 서재의 도서를 선택하고 오늘의 감상과 생각을 남겨보세요.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                연결할 도서 <span className="text-destructive">*</span>
              </label>
              <select
                required
                value={form.book_id}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, book_id: e.target.value }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="" disabled>
                  도서를 선택하세요
                </option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} — {book.author}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                기록 날짜 <span className="text-destructive">*</span>
              </label>
              <input
                type="date"
                required
                value={form.recorded_at}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, recorded_at: e.target.value }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                독서 감상 및 생각 <span className="text-destructive">*</span>
              </label>
              <textarea
                required
                rows={5}
                value={form.content}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, content: e.target.value }))
                }
                placeholder="책을 읽으며 떠오른 생각이나 인상 깊었던 부분을 자유롭게 적어보세요."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            {errorMessage && (
              <p className="text-xs text-destructive">{errorMessage}</p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                취소
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                {editingRecord ? "수정 완료" : "저장하기"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {/* Quote Create / Edit Dialog */}
      <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingQuote ? "인상 깊은 문장 수정" : "인상 깊은 문장 등록"}
            </DialogTitle>
            <DialogDescription>
              마음에 오래 남은 문장과 그 이유를 기록해 두세요.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => void handleQuoteSubmit(e)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                연결할 도서 <span className="text-destructive">*</span>
              </label>
              <select
                required
                value={quoteForm.book_id}
                onChange={(e) =>
                  setQuoteForm((prev) => ({
                    ...prev,
                    book_id: e.target.value,
                    reading_record_id: "",
                  }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="" disabled>
                  도서를 선택하세요
                </option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} — {book.author}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                관련 독서 기록 (선택 사항)
              </label>
              <select
                value={quoteForm.reading_record_id}
                onChange={(e) =>
                  setQuoteForm((prev) => ({
                    ...prev,
                    reading_record_id: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">선택 안 함</option>
                {recordsForSelectedQuoteBook.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.recorded_at} — {rec.content.slice(0, 30)}
                    {rec.content.length > 30 ? "..." : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                인용문 내용 <span className="text-destructive">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={quoteForm.quote}
                onChange={(e) =>
                  setQuoteForm((prev) => ({ ...prev, quote: e.target.value }))
                }
                placeholder="책에서 발견한 인상 깊은 문장을 그대로 적어보세요."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                해당 문장이 인상 깊었던 이유
              </label>
              <textarea
                rows={3}
                value={quoteForm.reason}
                onChange={(e) =>
                  setQuoteForm((prev) => ({ ...prev, reason: e.target.value }))
                }
                placeholder="이 문장이 왜 마음에 와닿았는지 적어보세요."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            {quoteErrorMessage && (
              <p className="text-xs text-destructive">{quoteErrorMessage}</p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuoteDialogOpen(false)}
              >
                취소
              </Button>
              <Button type="submit" disabled={isSavingQuote}>
                {isSavingQuote && (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                )}
                {editingQuote ? "수정 완료" : "저장하기"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

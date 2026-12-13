"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  BookOpen,
  Star,
  Pencil,
  Trash2,
  Loader2,
  LogIn,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyBookshelfIllustration } from "@/components/bookstore-illustrations";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";

type BookStatus = "want_to_read" | "reading" | "completed";

interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string;
  publisher: string | null;
  genre: string | null;
  cover_image_url: string | null;
  status: BookStatus;
  started_at: string | null;
  completed_at: string | null;
  rating: number | null;
  created_at: string;
  updated_at: string;
}

interface BookFormState {
  title: string;
  author: string;
  publisher: string;
  genre: string;
  cover_image_url: string;
  status: BookStatus;
  started_at: string;
  completed_at: string;
  rating: string;
}

const STATUS_LABELS: Record<BookStatus, string> = {
  want_to_read: "읽고 싶은 책",
  reading: "읽는 중",
  completed: "완독",
};

const EMPTY_FORM: BookFormState = {
  title: "",
  author: "",
  publisher: "",
  genre: "",
  cover_image_url: "",
  status: "want_to_read",
  started_at: "",
  completed_at: "",
  rating: "",
};

export default function LibraryPage() {
  const { user, isLoading: authLoading } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [books, setBooks] = useState<Book[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | BookStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [form, setForm] = useState<BookFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchBooks = useCallback(async () => {
    if (!user) {
      setBooks([]);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);
    const { data, error } = await supabase
      .from("books")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch books:", error.message);
    } else {
      setBooks((data as Book[]) ?? []);
    }
    setIsFetching(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!authLoading) {
      void fetchBooks();
    }
  }, [authLoading, fetchBooks]);

  const openCreateDialog = () => {
    setEditingBook(null);
    setForm(EMPTY_FORM);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const openEditDialog = (book: Book) => {
    setEditingBook(book);
    setForm({
      title: book.title,
      author: book.author,
      publisher: book.publisher ?? "",
      genre: book.genre ?? "",
      cover_image_url: book.cover_image_url ?? "",
      status: book.status,
      started_at: book.started_at ?? "",
      completed_at: book.completed_at ?? "",
      rating: book.rating ? String(book.rating) : "",
    });
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const trimmedTitle = form.title.trim();
    const trimmedAuthor = form.author.trim();
    if (!trimmedTitle || !trimmedAuthor) {
      setErrorMessage("도서 제목과 저자는 필수 입력 항목입니다.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    const payload = {
      user_id: user.id,
      title: trimmedTitle,
      author: trimmedAuthor,
      publisher: form.publisher.trim() || null,
      genre: form.genre.trim() || null,
      cover_image_url: form.cover_image_url.trim() || null,
      status: form.status,
      started_at: form.started_at || null,
      completed_at: form.completed_at || null,
      rating: form.rating ? Number(form.rating) : null,
    };

    if (editingBook) {
      const { data, error } = await supabase
        .from("books")
        .update(payload)
        .eq("id", editingBook.id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) {
        setErrorMessage("도서 수정 중 오류가 발생했습니다: " + error.message);
        setIsSaving(false);
        return;
      }

      setBooks((prev) =>
        prev.map((b) => (b.id === editingBook.id ? (data as Book) : b))
      );
    } else {
      const { data, error } = await supabase
        .from("books")
        .insert(payload)
        .select()
        .single();

      if (error) {
        setErrorMessage("도서 등록 중 오류가 발생했습니다: " + error.message);
        setIsSaving(false);
        return;
      }

      setBooks((prev) => [data as Book, ...prev]);
    }

    setIsSaving(false);
    setDialogOpen(false);
  };

  const handleDelete = async (book: Book) => {
    if (!user) return;
    const confirmed = window.confirm(
      `「${book.title}」 도서를 서재에서 삭제하시겠습니까?`
    );
    if (!confirmed) return;

    const { error } = await supabase
      .from("books")
      .delete()
      .eq("id", book.id)
      .eq("user_id", user.id);

    if (error) {
      alert("도서 삭제 중 오류가 발생했습니다: " + error.message);
      return;
    }

    setBooks((prev) => prev.filter((b) => b.id !== book.id));
  };

  const counts = useMemo(() => {
    return {
      all: books.length,
      want_to_read: books.filter((b) => b.status === "want_to_read").length,
      reading: books.filter((b) => b.status === "reading").length,
      completed: books.filter((b) => b.status === "completed").length,
    };
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      const matchesStatus =
        statusFilter === "all" || book.status === statusFilter;
      const matchesQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [books, statusFilter, searchQuery]);

  if (!authLoading && !user) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">
            읽고 싶은 책부터 완독한 책까지 차곡차곡
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            내 서재
          </h1>
        </div>
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-4">
            <BookOpen className="h-10 w-10 text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="font-medium">로그인이 필요합니다</p>
              <p className="text-sm text-muted-foreground">
                나만의 서재를 관리하려면 Google 계정으로 로그인해 주세요.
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
            읽고 싶은 책부터 완독한 책까지 차곡차곡
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            내 서재
          </h1>
        </div>
        <Button size="sm" onClick={openCreateDialog}>
          <Plus className="mr-1.5 h-4 w-4" />새 책 등록
        </Button>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `전체 (${counts.all})`],
              ["reading", `읽는 중 (${counts.reading})`],
              ["completed", `완독 (${counts.completed})`],
              ["want_to_read", `읽고 싶은 책 (${counts.want_to_read})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className="cursor-pointer"
            >
              <Badge variant={statusFilter === key ? "default" : "secondary"}>
                {label}
              </Badge>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm sm:w-64">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="제목 또는 저자 검색..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Book List */}
      {isFetching || authLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm">서재를 불러오는 중입니다...</span>
        </div>
      ) : books.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <EmptyBookshelfIllustration className="h-24 w-24" />
            <div className="space-y-1">
              <p className="font-handwriting text-xl text-[#4A3426]">
                아직 책장이 조용해요. 첫 책을 꽂아볼까요?
              </p>
              <p className="text-xs text-muted-foreground">
                우측 상단의 &lsquo;새 책 등록&rsquo; 버튼을 눌러 시작해 보세요.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : filteredBooks.length === 0 ? (
        <Card className="border-border/80 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center space-y-2">
            <Search className="h-8 w-8 text-muted-foreground/60" />
            <p className="font-medium">조건에 맞는 도서가 없습니다</p>
            <p className="text-sm text-muted-foreground">
              검색어나 상태 필터를 변경해 보세요.
            </p>
          </CardContent>
        </Card>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <Card
              key={book.id}
              className={`group/book flex flex-col justify-between border-l-4 transition-all duration-300 ease-out hover:-translate-y-2 hover:rotate-[0.6deg] ${
                book.status === "completed"
                  ? "border-l-[#C0674A]"
                  : book.status === "reading"
                  ? "border-l-[#7C8F6B]"
                  : "border-l-[#D9A441]"
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  {book.cover_image_url ? (
                    <div className="relative overflow-hidden rounded-md border border-[#EADBC4] shadow-[inset_6px_0_10px_-4px_rgba(74,52,38,0.25)]">
                      <img
                        src={book.cover_image_url}
                        alt={book.title}
                        className="h-16 w-11 object-cover transition-transform duration-300 ease-out group-hover/book:scale-105"
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex h-16 w-11 flex-col items-center justify-center rounded-md border border-[#EADBC4] px-1 text-center shadow-[inset_6px_0_10px_-4px_rgba(74,52,38,0.2)] transition-transform duration-300 ease-out group-hover/book:scale-105 ${
                        book.status === "completed"
                          ? "bg-[#C0674A]/15 text-[#6B4226]"
                          : book.status === "reading"
                          ? "bg-[#7C8F6B]/15 text-[#4A3426]"
                          : "bg-[#D9A441]/15 text-[#6B4226]"
                      }`}
                    >
                      <BookOpen className="h-4 w-4 mb-0.5 opacity-70" />
                      <span className="text-[8px] font-serif leading-tight line-clamp-2">
                        {book.title}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Badge
                      variant="secondary"
                      className={
                        book.status === "completed"
                          ? "bg-[#C0674A]/15 text-[#C0674A]"
                          : book.status === "reading"
                          ? "bg-[#7C8F6B]/15 text-[#5A6D4A]"
                          : "bg-[#D9A441]/15 text-[#8A651B]"
                      }
                    >
                      {STATUS_LABELS[book.status]}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-60 group-hover/book:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                      onClick={() => openEditDialog(book)}
                      aria-label="도서 수정"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-60 group-hover/book:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                      onClick={() => void handleDelete(book)}
                      aria-label="도서 삭제"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <CardTitle className="font-serif text-base pt-2">{book.title}</CardTitle>
                <CardDescription>
                  {book.author}
                  {book.publisher ? ` · ${book.publisher}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>{book.genre ?? "장르 미지정"}</span>
                  {book.rating ? (
                    <span className="flex items-center gap-1 text-foreground font-medium">
                      <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                      {book.rating}.0
                    </span>
                  ) : (
                    <span>별점 미등록</span>
                  )}
                </div>
                {(book.started_at || book.completed_at) && (
                  <p className="text-[11px] text-muted-foreground/80">
                    {book.started_at ? `시작 ${book.started_at}` : ""}
                    {book.started_at && book.completed_at ? " · " : ""}
                    {book.completed_at ? `완독 ${book.completed_at}` : ""}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </section>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingBook ? "도서 정보 수정" : "새 책 등록"}
            </DialogTitle>
            <DialogDescription>
              서재에 보관할 도서 정보를 입력해 주세요.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium">
                  도서 제목 <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="예: 아몬드"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">
                  저자 <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.author}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, author: e.target.value }))
                  }
                  placeholder="예: 손원평"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">출판사</label>
                <input
                  type="text"
                  value={form.publisher}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, publisher: e.target.value }))
                  }
                  placeholder="예: 창비"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">장르</label>
                <input
                  type="text"
                  value={form.genre}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, genre: e.target.value }))
                  }
                  placeholder="예: 소설, 인문, 에세이"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">독서 상태</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      status: e.target.value as BookStatus,
                    }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="want_to_read">읽고 싶은 책</option>
                  <option value="reading">읽는 중</option>
                  <option value="completed">완독</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium">표지 이미지 URL</label>
                <input
                  type="url"
                  value={form.cover_image_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      cover_image_url: e.target.value,
                    }))
                  }
                  placeholder="https://..."
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">독서 시작일</label>
                <input
                  type="date"
                  value={form.started_at}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, started_at: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">완독일</label>
                <input
                  type="date"
                  value={form.completed_at}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      completed_at: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium">별점</label>
                <select
                  value={form.rating}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, rating: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">선택 안 함</option>
                  <option value="5">★★★★★ (5점)</option>
                  <option value="4">★★★★☆ (4점)</option>
                  <option value="3">★★★☆☆ (3점)</option>
                  <option value="2">★★☆☆☆ (2점)</option>
                  <option value="1">★☆☆☆☆ (1점)</option>
                </select>
              </div>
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
                {editingBook ? "수정 완료" : "등록하기"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

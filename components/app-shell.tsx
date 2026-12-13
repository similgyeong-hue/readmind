"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  NotebookPen,
  Sparkles,
  BarChart3,
  Menu,
  BookMarked,
  LogIn,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/contexts/auth-context";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_ITEMS = [
  {
    label: "대시보드",
    description: "오늘의 독서 현황",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "내 서재",
    description: "내 서재의 책들",
    href: "/library",
    icon: BookOpen,
  },
  {
    label: "독서 기록",
    description: "감상과 인용문 기록",
    href: "/records",
    icon: NotebookPen,
  },
  {
    label: "AI 독서 분석",
    description: "AI 도서 깊이 읽기",
    href: "/analysis",
    icon: Sparkles,
  },
  {
    label: "나의 독서 리포트",
    description: "나의 독서 성향 리포트",
    href: "/report",
    icon: BarChart3,
  },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all duration-250 ease-out overflow-hidden",
              isActive
                ? "bg-[#6B4226] text-[#FFFBF3] shadow-[0_4px_12px_rgba(107,66,38,0.22)]"
                : "text-[#4A3426]/85 hover:bg-[#FFFBF3]/60 hover:text-[#4A3426]"
            )}
          >
            {/* 왼쪽 책갈피 리본 */}
            <span
              className={cn(
                "absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#C0674A] transition-transform duration-250 ease-out",
                isActive
                  ? "translate-x-0"
                  : "-translate-x-2 group-hover:translate-x-0"
              )}
            />
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-transform duration-250 ease-out group-hover:-rotate-8",
                isActive ? "text-[#F3DCA8]" : "text-[#6B4226]"
              )}
            />
            <div className="flex flex-col">
              <span className="font-medium leading-tight">{item.label}</span>
              <span
                className={cn(
                  "text-[11px] leading-tight mt-0.5",
                  isActive ? "text-[#FFFBF3]/80" : "text-[#8A7261]"
                )}
              >
                {item.description}
              </span>
            </div>
          </Link>
        );
      })}
    </nav>
  );
}

function UserProfileMenu() {
  const { user, isLoading, signOut } = useAuth();

  if (isLoading) {
    return (
      <div className="h-9 w-9 rounded-full bg-muted animate-pulse" />
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className={buttonVariants({ variant: "outline", size: "sm" }) + " w-full justify-start"}
      >
        <LogIn className="mr-2 h-4 w-4 text-primary" />
        로그인
      </Link>
    );
  }

  const metadata = user.user_metadata ?? {};
  const fullName =
    (metadata.full_name as string | undefined) ??
    (metadata.name as string | undefined) ??
    "독서가";
  const avatarUrl =
    (metadata.avatar_url as string | undefined) ??
    (metadata.picture as string | undefined);
  const initial = fullName.charAt(0).toUpperCase();

  return (
    <Popover>
      <PopoverTrigger
        aria-label="사용자 프로필 메뉴"
        className="flex w-full items-center gap-3 rounded-xl border border-border/80 bg-card/70 px-3 py-2 text-left shadow-[0_1px_2px_rgba(44,38,35,0.03)] transition-all duration-300 ease-out hover:bg-card hover:border-[#D6C7B2] hover:shadow-xs cursor-pointer focus:outline-none"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={fullName}
            referrerPolicy="no-referrer"
            className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-primary/20 ring-offset-1 ring-offset-card"
          />
        ) : (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium ring-2 ring-primary/20 ring-offset-1 ring-offset-card">
            {initial}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-foreground">
            {fullName}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {user.email}
          </p>
        </div>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-3 space-y-3">
        <div className="space-y-0.5 border-b border-border pb-2.5">
          <p className="text-sm font-medium leading-none">{fullName}</p>
          <p className="text-xs text-muted-foreground truncate">
            {user.email}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void signOut()}
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </Button>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-foreground paper-grain">
      {/* Desktop Sidebar (나무 책장 느낌) */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#DFCEB5] bg-gradient-to-b from-[#EFE3D0] to-[#E6D5BC] px-4 py-6">
        <Link
          href="/"
          className="group/logo flex items-center gap-2.5 px-2 mb-7"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6B4226] text-[#FFFBF3] shadow-[0_3px_10px_rgba(107,66,38,0.25)] transition-transform duration-300 ease-out group-hover/logo:-rotate-6 group-hover/logo:scale-105">
            <BookMarked className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-lg font-semibold tracking-tight leading-none text-[#4A3426]">
              READMIND
            </span>
            <span className="text-[11px] text-[#8A7261] mt-1 flex items-center gap-1">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#C0674A]" />
              조용한 나만의 서재
            </span>
          </div>
        </Link>

        <div className="flex-1 overflow-y-auto">
          <NavLinks />
        </div>

        <div className="mt-6 space-y-4">
          {/* 포스트잇 메모지 카드 */}
          <div className="relative -rotate-[1.5deg] rounded-lg border border-[#E5D3B3] bg-[#FFF8DC] px-3.5 py-3 shadow-[0_4px_12px_rgba(107,66,38,0.08)] transition-transform duration-300 ease-out hover:rotate-0">
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-10 rounded-xs bg-[#E8D5B5]/80 border border-[#D8C29E]/60" />
            <p className="text-[11px] font-medium text-[#8A7261] mb-1">
              오늘의 한 줄
            </p>
            <p className="font-handwriting text-base leading-snug text-[#4A3426]">
              “좋은 책은 조용한 방 안에서 만나는 가장 따뜻한 대화입니다.”
            </p>
          </div>
          <UserProfileMenu />
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-sidebar/95 backdrop-blur px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookMarked className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold tracking-tight">
            READMIND
          </span>
        </Link>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="메뉴 열기"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <Menu className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-sidebar p-5">
            <SheetHeader className="mb-6 text-left">
              <SheetTitle className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <BookMarked className="h-4 w-4" />
                </div>
                <span>READMIND</span>
              </SheetTitle>
            </SheetHeader>
            <NavLinks onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen">
        <main className="flex-1">
          <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
            {children}
          </div>
        </main>
        <footer className="border-t border-dashed border-[#DFCEB5] bg-[#FAF3E7]/80">
          <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8A7261]">
            <span className="flex items-center gap-1.5 font-serif tracking-wide text-[#4A3426]/80">
              <BookMarked className="h-3.5 w-3.5 text-[#C0674A]" />
              READMIND
            </span>
            <span>Copyright READMIND by Shim ilgyeong</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

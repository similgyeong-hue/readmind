"use client";

import Link from "next/link";
import { BookMarked, ArrowLeft } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";

export default function LoginPage() {
  const { signInWithGoogle, isLoading } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm space-y-7">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
            <BookMarked className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl font-semibold tracking-tight">
              READMIND
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              책을 읽고, 기록하고, AI와 함께 사유를 깊게 만드는
              <br />
              조용한 나만의 서재
            </p>
          </div>
        </div>

        <Card className="border-border/80 shadow-[0_1px_3px_rgba(44,38,35,0.05)]">
          <CardHeader className="text-center space-y-1 pb-4">
            <CardTitle className="font-serif text-lg font-medium">
              서재에 들어가기
            </CardTitle>
            <CardDescription className="text-xs">
              Google 계정으로 간편하게 시작하고 독서 기록을 보관하세요.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-neutral-800 shadow-xs transition-colors hover:bg-neutral-50 active:bg-neutral-100 disabled:opacity-50 cursor-pointer"
            >
              <svg
                className="h-4.5 w-4.5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span>Google로 계속하기</span>
            </button>

            <p className="text-center text-[11px] text-muted-foreground/80 leading-relaxed">
              로그인 시 READMIND의 이용약관 및 개인정보처리방침에 동의하게
              됩니다.
            </p>
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <Link
            href="/"
            className={
              buttonVariants({ variant: "ghost", size: "sm" }) +
              " text-xs text-muted-foreground"
            }
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            서재 둘러보기로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}

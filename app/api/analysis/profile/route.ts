import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ReaderProfileSchema = z.object({
  recurringKeywords: z
    .array(z.string())
    .min(1)
    .max(12)
    .describe("전체 독서 기록과 인용문에서 반복적으로 등장하는 주요 키워드"),
  commonThemes: z
    .array(
      z.object({
        theme: z.string().describe("공통적으로 관심을 보이는 주제"),
        evidence: z.string().describe("기록에서 확인되는 근거"),
      })
    )
    .min(1)
    .describe("공통적으로 관심을 보이는 주제 목록"),
  emotionalExpressions: z
    .string()
    .describe("독서 기록에 실제로 나타나는 감정 표현 분석 (심리 진단 금지)"),
  readingAndInterpretationTendency: z
    .string()
    .describe("기록에 드러난 독서 및 해석 경향"),
  overallSummary: z
    .string()
    .describe("전체 독서 기록에 대한 종합 요약"),
  nextReadingSuggestions: z
    .string()
    .describe("지금까지의 기록을 바탕으로 한 다음 독서 방향 제안"),
});

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const [booksRes, recordsRes, quotesRes] = await Promise.all([
      supabase
        .from("books")
        .select("id, title, author, genre")
        .eq("user_id", user.id),
      supabase
        .from("reading_records")
        .select("book_id, recorded_at, content")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: true }),
      supabase
        .from("favorite_quotes")
        .select("book_id, quote, reason")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true }),
    ]);

    const books = booksRes.data ?? [];
    const records = recordsRes.data ?? [];
    const quotes = quotesRes.data ?? [];

    if (records.length < 3) {
      return NextResponse.json(
        {
          error:
            "종합 독서 성향 분석은 독서 기록이 3개 이상일 때 가능합니다.",
        },
        { status: 400 }
      );
    }

    const bookMap = new Map(books.map((b) => [b.id, b]));

    const prompt = `당신은 객관적이고 따뜻한 독서 기록 분석가입니다.
아래 제공된 사용자의 실제 독서 기록, 도서 정보, 인상 깊은 문장만을 근거로 종합 독서 성향 분석을 한국어로 작성해 주세요.

[중요 주의 사항]
1. 반드시 아래 제공된 실제 독서 기록에 나타난 내용만 근거로 분석하세요.
2. 사용자의 성격이나 심리 상태를 진단하지 마세요.
3. 기록에 없는 관심사나 취향을 임의로 만들어내지 마세요.

[등록된 도서 (${books.length}권)]
${books
  .map(
    (b, i) =>
      `${i + 1}. ${b.title} (저자: ${b.author}, 장르: ${b.genre ?? "미입력"})`
  )
  .join("\n")}

[전체 독서 기록 (${records.length}편)]
${records
  .map((r, i) => {
    const book = bookMap.get(r.book_id);
    return `${i + 1}. [${book?.title ?? "도서"}] (${r.recorded_at}) ${r.content}`;
  })
  .join("\n")}

[인상 깊은 문장 (${quotes.length}개)]
${
  quotes.length > 0
    ? quotes
        .map((q, i) => {
          const book = bookMap.get(q.book_id);
          return `${i + 1}. [${book?.title ?? "도서"}] "${q.quote}"${
            q.reason ? ` — 이유: ${q.reason}` : ""
          }`;
        })
        .join("\n")
    : "등록된 인용문 없음"
}`;

    const { object: profileData } = await generateObject({
      model: google("gemini-3.1-flash-lite-preview"),
      schema: ReaderProfileSchema,
      prompt,
    });

    const { data: savedProfile, error: saveError } = await supabase
      .from("reader_profiles")
      .insert({
        user_id: user.id,
        profile_data: profileData,
        record_count: records.length,
      })
      .select("*")
      .single();

    if (saveError) {
      return NextResponse.json(
        { error: "분석 결과 저장 중 오류가 발생했습니다: " + saveError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ profile: savedProfile });
  } catch (error) {
    console.error("Reader profile analysis error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `종합 독서 성향 분석 중 오류가 발생했습니다: ${error.message}`
            : "종합 독서 성향 분석 중 알 수 없는 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}

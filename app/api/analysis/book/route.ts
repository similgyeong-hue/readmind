import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const BookAnalysisSchema = z.object({
  topKeywords: z
    .array(z.string())
    .min(1)
    .max(10)
    .describe("독서 기록과 인용문에서 추출한 주요 키워드 TOP 10"),
  recurringThemes: z
    .array(
      z.object({
        theme: z.string().describe("반복적으로 등장하는 주제명"),
        description: z.string().describe("해당 주제에 대한 설명"),
      })
    )
    .min(1)
    .describe("반복적으로 등장하는 주요 주제 분석"),
  emotionsAndImpressions: z
    .string()
    .describe("독서 기록에 나타난 사용자의 감정 및 인상 분석"),
  summary: z.string().describe("사용자의 독서 감상 내용 요약"),
  readingTendency: z
    .string()
    .describe("사용자의 해석 방식 및 감상 경향 분석"),
  comprehensiveInterpretation: z
    .string()
    .describe("해당 도서에 대한 AI 종합 해석"),
});

export async function POST(request: Request) {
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

    const body = (await request.json()) as { bookId?: string };
    const bookId = body.bookId;

    if (!bookId) {
      return NextResponse.json(
        { error: "분석할 도서를 선택해 주세요." },
        { status: 400 }
      );
    }

    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("*")
      .eq("id", bookId)
      .eq("user_id", user.id)
      .single();

    if (bookError || !book) {
      return NextResponse.json(
        { error: "도서 정보를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const [recordsRes, quotesRes] = await Promise.all([
      supabase
        .from("reading_records")
        .select("recorded_at, content")
        .eq("book_id", bookId)
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: true }),
      supabase
        .from("favorite_quotes")
        .select("quote, reason")
        .eq("book_id", bookId)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true }),
    ]);

    const records = recordsRes.data ?? [];
    const quotes = quotesRes.data ?? [];

    if (records.length === 0) {
      return NextResponse.json(
        {
          error:
            "분석할 독서 기록이 없습니다. 먼저 해당 도서에 대한 독서 기록을 작성해 주세요.",
        },
        { status: 400 }
      );
    }

    const prompt = `당신은 따뜻하고 통찰력 있는 문학/독서 큐레이터입니다.
사용자가 읽은 도서와 직접 작성한 독서 기록, 그리고 인상 깊은 문장을 바탕으로 깊이 있는 독서 분석을 한국어로 작성해 주세요.

[도서 정보]
- 제목: ${book.title}
- 저자: ${book.author}
- 출판사: ${book.publisher ?? "미입력"}
- 장르: ${book.genre ?? "미입력"}
- 독서 상태: ${book.status}
- 별점: ${book.rating ? `${book.rating}점` : "미등록"}

[독서 기록 (${records.length}편)]
${records
  .map((r, i) => `${i + 1}. (${r.recorded_at}) ${r.content}`)
  .join("\n")}

[인상 깊은 문장 (${quotes.length}개)]
${
  quotes.length > 0
    ? quotes
        .map(
          (q, i) =>
            `${i + 1}. "${q.quote}"${q.reason ? ` — 이유: ${q.reason}` : ""}`
        )
        .join("\n")
    : "등록된 인용문 없음"
}`;

    const { object: analysisResult } = await generateObject({
      model: google("gemini-3.1-flash-lite-preview"),
      schema: BookAnalysisSchema,
      prompt,
    });

    const { data: savedAnalysis, error: saveError } = await supabase
      .from("book_analyses")
      .insert({
        book_id: bookId,
        user_id: user.id,
        analysis: analysisResult,
      })
      .select("*")
      .single();

    if (saveError) {
      return NextResponse.json(
        { error: "분석 결과 저장 중 오류가 발생했습니다: " + saveError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ analysis: savedAnalysis });
  } catch (error) {
    console.error("Book analysis error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `AI 분석 중 오류가 발생했습니다: ${error.message}`
            : "AI 분석 중 알 수 없는 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}

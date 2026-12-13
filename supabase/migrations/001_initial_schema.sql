-- ============================================================================
-- ReadMind 초기 데이터베이스 스키마
-- ============================================================================

-- updated_at 자동 갱신 트리거 함수
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. books (도서)
-- ============================================================================
CREATE TABLE public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  author text NOT NULL,
  publisher text,
  genre text,
  cover_image_url text,
  status text NOT NULL DEFAULT 'want_to_read'
    CHECK (status IN ('want_to_read', 'reading', 'completed')),
  started_at date,
  completed_at date,
  rating smallint CHECK (rating >= 1 AND rating <= 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_books_user_id ON public.books(user_id);
CREATE INDEX idx_books_status ON public.books(user_id, status);

CREATE TRIGGER set_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 2. reading_records (독서 기록)
-- ============================================================================
CREATE TABLE public.reading_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recorded_at date NOT NULL DEFAULT CURRENT_DATE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reading_records_book_id ON public.reading_records(book_id);
CREATE INDEX idx_reading_records_user_id ON public.reading_records(user_id);

CREATE TRIGGER set_reading_records_updated_at
  BEFORE UPDATE ON public.reading_records
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. favorite_quotes (인상 깊은 문장)
-- ============================================================================
CREATE TABLE public.favorite_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  reading_record_id uuid REFERENCES public.reading_records(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quote text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_favorite_quotes_book_id ON public.favorite_quotes(book_id);
CREATE INDEX idx_favorite_quotes_user_id ON public.favorite_quotes(user_id);

-- ============================================================================
-- 4. book_analyses (도서 AI 분석)
-- ============================================================================
CREATE TABLE public.book_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  analysis jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_book_analyses_book_id ON public.book_analyses(book_id);
CREATE INDEX idx_book_analyses_user_id ON public.book_analyses(user_id);

-- ============================================================================
-- 5. reader_profiles (독서 성향 AI 분석)
-- ============================================================================
CREATE TABLE public.reader_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_data jsonb NOT NULL,
  record_count integer NOT NULL DEFAULT 0 CHECK (record_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reader_profiles_user_id ON public.reader_profiles(user_id);

-- ============================================================================
-- PostgREST API 접근 권한 (GRANT)
-- ============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.books TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reading_records TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.favorite_quotes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.book_analyses TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reader_profiles TO anon, authenticated;

-- ============================================================================
-- Row Level Security (RLS) 활성화 및 Policy 설정
-- ============================================================================
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reader_profiles ENABLE ROW LEVEL SECURITY;

-- books 정책
CREATE POLICY "Users can view their own books"
  ON public.books FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own books"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own books"
  ON public.books FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own books"
  ON public.books FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- reading_records 정책
CREATE POLICY "Users can view their own reading_records"
  ON public.reading_records FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reading_records"
  ON public.reading_records FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND b.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own reading_records"
  ON public.reading_records FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND b.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own reading_records"
  ON public.reading_records FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- favorite_quotes 정책
CREATE POLICY "Users can view their own favorite_quotes"
  ON public.favorite_quotes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own favorite_quotes"
  ON public.favorite_quotes FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND b.user_id = auth.uid()
    )
    AND (
      reading_record_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.reading_records rr
        WHERE rr.id = reading_record_id AND rr.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update their own favorite_quotes"
  ON public.favorite_quotes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND b.user_id = auth.uid()
    )
    AND (
      reading_record_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.reading_records rr
        WHERE rr.id = reading_record_id AND rr.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete their own favorite_quotes"
  ON public.favorite_quotes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- book_analyses 정책
CREATE POLICY "Users can view their own book_analyses"
  ON public.book_analyses FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own book_analyses"
  ON public.book_analyses FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND b.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own book_analyses"
  ON public.book_analyses FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND b.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own book_analyses"
  ON public.book_analyses FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- reader_profiles 정책
CREATE POLICY "Users can view their own reader_profiles"
  ON public.reader_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reader_profiles"
  ON public.reader_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reader_profiles"
  ON public.reader_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reader_profiles"
  ON public.reader_profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

# 📝 오늘 배운 한 줄 (TIL Board)

닉네임과 한 줄(140자)을 남기면 Supabase에 저장되고 최신순으로 보여 주는 웹앱입니다.

- 기획: [IDEA.md](IDEA.md) · 작업 절차: [업무지침서.md](업무지침서.md)
- 스택: Next.js (App Router) + TypeScript + Tailwind CSS, Supabase, Vercel

## 실행

1. Supabase SQL Editor에서 `supabase/schema.sql` 실행
2. `.env.example`을 `.env.local`로 복사하고 URL·anon key 입력
3. 개발 서버 실행

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # 배포 전 확인
```

Vercel 배포 시 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`를 프로젝트 환경변수에 등록합니다.

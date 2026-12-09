# 📝 오늘 배운 한 줄 (TIL Board)

## 주제
하루에 하나, 배운 것을 **닉네임 + 한 줄(140자)** 로 남기고 모두의 기록을 최신순으로 보는 익명 TIL(Today I Learned) 게시판입니다.
로그인 없이 쓰되, 글을 쓸 때 정한 **수정 비밀번호**(bcrypt 해시로 저장)가 맞을 때만 수정·삭제할 수 있습니다.

- 배포 URL: **(배포 후 기입 — 예: `https://<프로젝트>.vercel.app`)**
- 기획: [IDEA.md](IDEA.md) · 작업 절차: [업무지침서.md](업무지침서.md)

## 기술 스택
| 구분 | 사용 기술 |
|---|---|
| 프런트엔드 | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4 |
| 백엔드 | Next.js Route Handlers (`app/api/**/route.ts`) — REST API |
| 데이터베이스 | Supabase (PostgreSQL, Row Level Security, `pgcrypto`) — `@supabase/supabase-js`, **anon 키만 사용** |
| 배포 | Vercel (GitHub 연동) |

## 실행 방법
1. Supabase SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다.
   (이미 v1 테이블이 있다면 `supabase/migration_v2.sql`만 실행)
2. `.env.example`을 `.env.local`로 복사하고 Supabase 대시보드 → Project Settings → API의 값을 넣습니다.
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
3. 실행
   ```bash
   npm install
   npm run dev    # http://localhost:3000
   npm run build  # 프로덕션 빌드 확인
   npm run lint
   ```
4. Vercel 배포 시 위 두 환경변수를 프로젝트 설정에 등록합니다. `service_role` 키는 사용하지 않습니다.

## 화면
| 경로 | 내용 |
|---|---|
| `/` | 글 작성 폼(닉네임·수정 비밀번호·내용) + 최신순 목록(최대 50개) |
| `/posts/[id]` | 글 상세 + 수정(닉네임·내용)·삭제(비밀번호 확인, 삭제 전 확인 창) |

검증 오류·비밀번호 불일치·네트워크 오류는 폼 아래에 한국어 메시지로 표시하고, 없는 글은 "글을 찾을 수 없어요" 화면을 보여 줍니다. 모바일(375px) 폭에 맞춘 반응형 레이아웃입니다.

## API 목록
모든 응답은 JSON이며 성공 시 `{ "data": ... }`, 실패 시 `{ "error": "메시지" }` 형식입니다.

| 메서드 | 경로 | 요청 body | 성공 | 실패 |
|---|---|---|---|---|
| GET | `/api/posts` | — | 200 글 목록(최신순 50개) | 500 |
| POST | `/api/posts` | `{ nickname, content, password }` | 201 생성된 글 | 400, 500 |
| GET | `/api/posts/{id}` | — | 200 글 | 400, 404, 500 |
| PATCH | `/api/posts/{id}` | `{ password, nickname?, content? }` | 200 수정된 글 | 400, 403, 404, 500 |
| DELETE | `/api/posts/{id}` | `{ password }` | 200 `{ id }` | 400, 403, 404, 500 |

입력 검증(서버 API와 화면 양쪽, DB `check` 제약까지 3중):
- 닉네임 1~20자, 내용 1~140자 (앞뒤 공백 제거 후, 이모지도 1자로 계산)
- 수정 비밀번호 4~64자

| 상태 코드 | 의미 |
|---|---|
| 400 | JSON 형식 오류, 길이 위반, 비밀번호 형식 오류, 잘못된 ID 형식, 바꿀 필드 없음, 같은 글 연속 등록 |
| 403 | 비밀번호 불일치 (비밀번호 없이 쓴 v1 글 포함) |
| 404 | 해당 ID의 글이 없음 |
| 500 | DB 오류 (상세 원인은 서버 로그에만 기록) |

예시:
```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{"nickname":"kim","content":"RLS is row level security","password":"1234"}'

curl -X PATCH http://localhost:3000/api/posts/<id> \
  -H "Content-Type: application/json" -d '{"password":"1234","content":"updated"}'

curl -X DELETE http://localhost:3000/api/posts/<id> \
  -H "Content-Type: application/json" -d '{"password":"1234"}'
```

## DB 구조
테이블 `til_posts` (정의: [`supabase/schema.sql`](supabase/schema.sql))

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| `id` | uuid | PK, 기본값 `gen_random_uuid()` | 글 ID |
| `nickname` | text | not null, 1~20자 | 닉네임 |
| `content` | text | not null, 1~140자 | 내용 |
| `created_at` | timestamptz | not null, 기본값 `now()` | 작성 시각 |
| `password_hash` | text | null 허용 (v1 글) | 수정 비밀번호의 bcrypt 해시 |

### 권한과 보안 설계
anon 키는 브라우저에도 노출될 수 있는 공개 키이므로, **테이블을 직접 바꾸는 권한은 하나도 주지 않습니다.**

| 작업 | anon 키 권한 |
|---|---|
| `select` | `id, nickname, content, created_at` 컬럼만 허용 (RLS 정책 "anyone can read") — `password_hash`는 읽을 수 없음 |
| `insert` / `update` / `delete` | 테이블 직접 실행 **불가** (권한 회수, RLS 정책 없음) |
| 함수 실행 | 아래 3개 함수만 허용 |

| DB 함수 (`security definer`) | 동작 | 반환 |
|---|---|---|
| `create_post(p_nickname, p_content, p_password)` | 비밀번호를 `crypt(pw, gen_salt('bf'))`로 해시해 저장 | 생성된 행 |
| `update_post(p_id, p_password, p_nickname, p_content)` | 해시를 비교해 맞을 때만 수정 (null 필드는 유지) | `ok` / `not_found` / `forbidden` |
| `delete_post(p_id, p_password)` | 해시를 비교해 맞을 때만 삭제 | `ok` / `not_found` / `forbidden` |

API는 함수의 반환값을 200 / 404 / 403으로 변환합니다. 비밀번호 원문은 DB에 저장되지 않고, 해시는 API 응답에도 포함되지 않습니다.

## 폴더 구조
```
app/
  page.tsx                  목록 + 작성 화면
  posts/[id]/page.tsx       상세 화면 (not-found.tsx 포함)
  api/posts/route.ts        GET 목록, POST 작성
  api/posts/[id]/route.ts   GET 상세, PATCH 수정, DELETE 삭제
components/                 PostForm, PostList, PostDetail, PostEditor, ContentField
lib/
  posts.ts                  Supabase 접근(조회·rpc) 모음
  validation.ts             입력 검증 (API·화면 공용)
  http.ts                   API 응답 헬퍼
  apiClient.ts              브라우저용 API 호출 헬퍼
  supabase.ts, types.ts, formatRelativeTime.ts
supabase/
  schema.sql                전체 스키마 (v1 + v2)
  migration_v2.sql          v1 → v2 마이그레이션
```

## 한계
- 비밀번호 무차별 대입 방지(시도 횟수 제한)는 구현하지 않았습니다.
- v1에서 비밀번호 없이 작성된 글은 수정·삭제할 수 없습니다.
- 없는 글 화면은 스트리밍 렌더링 특성상 HTTP 상태가 200으로 응답됩니다 (API는 404).

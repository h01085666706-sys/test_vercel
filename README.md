# 📝 오늘 배운 한 줄 (TIL Board)

## 주제
하루에 하나, 배운 것을 **닉네임 + 한 줄(140자)** 로 남기고 모두의 기록을 최신순으로 보는 익명 TIL(Today I Learned) 게시판입니다.
로그인 없이 쓰되, 글을 쓸 때 정한 **수정 비밀번호**(bcrypt 해시로 저장)가 맞을 때만 수정·삭제할 수 있습니다.

- 배포 URL: **https://test-vercel-five-lime.vercel.app**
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

입력 검증(화면과 서버 API에서 같은 함수 `lib/validation.ts` 사용, DB `check` 제약은 길이만 검사):
- 닉네임 1~20자, 내용 1~140자 (앞뒤 공백 제거 후, 이모지도 1자로 계산)
- 수정 비밀번호 4~64자
- 제어 문자(NUL 등)와 깨진 문자는 400으로 거부 (내용의 줄바꿈은 허용)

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

## 한계와 다음에 할 점
reviewer 서브에이전트 리뷰에서 나온 항목 중 DB 변경이 필요한 1~5번은 이번 제출 범위에서 제외했습니다.

1. ⭐ **[가장 중요한 다음 과제]** 비밀번호 시도 횟수 제한이 없어 4자리 숫자 비밀번호는 대입으로 뚫릴 수 있음 → DB 함수 안에서 실패 횟수 제한, 해시 비용 상향(`gen_salt('bf', 10)`), 최소 길이 상향
2. DB 함수를 anon 키로 직접 호출하면 앞뒤 공백 제거·연속 중복 차단 검증을 우회할 수 있음 → 같은 검증을 DB 함수와 `check` 제약에도 추가
3. 비밀번호 상한(64자)이 bcrypt의 72바이트 한계와 맞지 않아 긴 한글 비밀번호의 뒷부분이 무시됨 → 바이트 기준(72바이트)으로 제한
4. 같은 글 연속 등록 검사가 조회와 저장으로 나뉘어 있어 거의 동시 요청은 둘 다 저장될 수 있음 → 검사와 저장을 DB 함수 하나에서 처리
5. `security definer` 함수의 `search_path`가 권장 방식(`''` + 스키마 명시)보다 느슨함 → 스키마를 명시하도록 변경

그 밖의 한계:
- v1에서 비밀번호 없이 작성된 글은 수정·삭제할 수 없습니다.
- 없는 글 화면은 스트리밍 렌더링 특성상 HTTP 상태가 200으로 응답됩니다 (API는 404).

## AI 활용 기록
Claude Code로 기획 → 구현 → 리뷰 → 배포 점검을 진행했습니다.

| 사용한 기능 | 위치 | 고른 이유 |
|---|---|---|
| CLAUDE.md (프로젝트 규칙) | [`CLAUDE.md`](CLAUDE.md) | 기술 스택, 작업 규칙(Plan 모드 먼저, 한 번에 한 기능, 커밋은 요청 시에만), 완료 기준을 매 작업마다 자동으로 지키게 하려고 |
| reviewer 서브에이전트 | [`.claude/agents/reviewer.md`](.claude/agents/reviewer.md) | 구현한 AI와 분리된 시각으로 보안(키 노출, RLS, 입력 검증)과 오류 처리를 점검하고, 도구를 Read·Grep·Glob로 제한해 리뷰 중 코드가 바뀌지 않게 하려고 |
| predeploy-check 스킬 | [`.claude/skills/predeploy-check/SKILL.md`](.claude/skills/predeploy-check/SKILL.md) | 린트 → 빌드 → .env 미추적 → README 배포 URL 확인을 매번 같은 순서로 빠짐없이 반복하려고 |

| 안 쓴 기능 | 이유 |
|---|---|
| 훅(Hooks) | 1인·소규모 프로젝트라 자동 실행보다 필요할 때 스킬로 점검하는 편이 단순해서 |
| 플러그인 | 필요한 기능이 서브에이전트와 스킬로 충분해 외부 의존을 늘리지 않으려고 |
| 멀티에이전트(병렬 작업) | 파일 수가 적고 단계가 순서대로 이어져 병렬로 나눌 이점이 없어서 |

### 잘된 사례
CLAUDE.md에 "service_role 금지, RLS 유지" 규칙을 적어 두고 수정·삭제 기능을 요청했다. Claude는 Plan 모드에서 먼저 설계를 제안했다. 테이블에 대한 직접 쓰기 권한은 모두 잠그고, 비밀번호를 확인하는 DB 함수(SECURITY DEFINER)를 통해서만 수정·삭제하는 방식이었다. 구현 뒤에는 anon 키로 테이블을 직접 수정·삭제하는 요청이 실제로 막히는지까지 스스로 시험했다.

### 아쉬운 사례
1. Supabase에 실행할 SQL에 필요 없는 `delete from til_posts where false;` 줄이 섞여 나왔다. 바로 실행하지 않고 파일(`supabase/migration_v2.sql`)로 저장하게 한 뒤 직접 읽어 보고 실행했다.
2. reviewer 서브에이전트를 만들자마자 호출했더니 "not found" 오류가 났다. 서브에이전트는 Claude Code를 시작할 때만 불러온다는 것을 알게 되었고, 재시작한 뒤 실행했다.

### 사람이 검토하고 고친 사례
reviewer가 7개 문제를 보고했다. 마감 시간을 고려해 DB를 다시 바꾸지 않아도 되는 6·7번만 코드로 고치고, 1~5번은 README의 한계로 남겼다. 비밀번호 무차별 대입(1번)은 가장 중요한 다음 과제로 표시했다. 같은 코드를 두 번 리뷰하자 같은 문제의 심각도 평가가 달라졌다. 이를 보고 AI 리뷰는 참고 자료로 쓰고 최종 판단은 사람이 해야 한다고 느꼈다.

수정 후 reviewer로 다시 리뷰하자, AI가 고친 6번 수정 자체에서 새 문제가 나왔다. 짝 없는 서로게이트를 거르는 정규식에 lookbehind가 쓰여, iOS 16.3 이하 Safari에서는 작성·수정 화면이 동작하지 않을 수 있다는 지적이었다. 새로 나온 낮은 심각도 문제 3건 중, 한 줄로 고칠 수 있고 실제 사용자에게 영향이 있는 이 문제만 골라 고쳤다. AI가 쓴 수정도 다시 검토해야 하고, 무엇을 고칠지는 사람이 정해야 한다는 것을 확인했다.

### 느낀 점과 다음에 할 점
AI는 코드를 빠르게 쓰지만, DB에 바로 적용되는 SQL처럼 되돌리기 어려운 부분은 사람이 반드시 읽고 확인해야 한다. 다음에는 처음부터 단계를 작게 나누어 단계마다 커밋하고, 훅으로 파일 저장 시 자동 검사를 붙여 보고 싶다.

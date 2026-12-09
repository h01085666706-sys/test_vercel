---
name: predeploy-check
description: TIL Board 배포 전 점검. 린트, 프로덕션 빌드, .env 파일이 git에 올라가지 않는지, README에 배포 URL이 있는지 순서대로 확인하고 결과를 표로 보고한다. "배포 전 점검", "배포해도 돼?", 커밋·푸시 직전에 사용.
---

# 배포 전 점검 (predeploy-check)

프로젝트 루트에서 아래 순서대로 실행한다. **점검만 하고 파일을 고치거나 커밋·푸시하지 않는다.**
한 단계가 실패해도 멈추지 말고 끝까지 점검한 뒤 한꺼번에 보고한다.

## 1. 린트
```bash
npm run lint
```
- 통과: 오류 0개 (경고는 개수만 기록)
- 실패: 오류 메시지의 파일:줄과 규칙 이름을 기록

## 2. 프로덕션 빌드
```bash
npm run build
```
- 통과: `✓ Compiled successfully` 와 라우트 표가 출력됨
- 실패: 첫 번째 오류 메시지와 파일 위치를 기록
- 참고: `.env.local`이 없으면 빌드는 되어도 실행 시 Supabase 연결이 실패한다. 이 경우 "환경변수 없음"으로 기록

## 3. .env 파일이 git에 올라가지 않는지
```bash
git ls-files | grep -E '(^|/)\.env' | grep -v '\.env\.example$'
git check-ignore .env.local
git log --all --oneline -- .env .env.local
```
- 통과 조건 (모두 만족):
  - 첫 줄 결과가 **비어 있음** (추적 중인 .env 파일 없음, `.env.example`만 허용)
  - `git check-ignore .env.local`이 `.env.local`을 출력 (무시 대상)
  - 과거 커밋 이력에도 .env 파일이 없음
- 추가 확인: `.env.example`의 값이 비어 있는지, 저장소 파일에 키 패턴이 없는지
  ```bash
  git grep -nE 'eyJ[A-Za-z0-9_-]{20,}|service_role[^_]' -- . ':!*.md'
  ```
  결과가 나오면 실패로 기록하고 **키 값 자체는 보고에 옮겨 적지 않는다.**

## 4. README에 배포 URL이 있는지
```bash
grep -nE 'https://[A-Za-z0-9.-]+\.vercel\.app' README.md
```
- 통과: 배포 URL 줄이 출력되고, "배포 후 기입" 같은 자리표시가 남아 있지 않음
  ```bash
  grep -n '배포 후 기입' README.md
  ```
- 가능하면 URL이 응답하는지 확인 (네트워크 사용 가능할 때만):
  ```bash
  curl -s -o /dev/null -w '%{http_code}' <배포 URL>
  ```

## 보고 형식
```
| 단계 | 결과 | 비고 |
|---|---|---|
| 1. 린트 | ✅ 통과 / ❌ 실패 | |
| 2. 빌드 | ✅ / ❌ | |
| 3. .env 미추적 | ✅ / ❌ | |
| 4. README 배포 URL | ✅ / ❌ | URL |
```
마지막 줄에 **배포 가능 / 배포 보류(이유)** 를 한 줄로 적는다. 실패 항목이 있으면 고치는 방법을 짧게 제안하되, 사용자가 요청하기 전에는 고치지 않는다.

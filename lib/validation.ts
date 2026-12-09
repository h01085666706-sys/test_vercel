import {
  CONTENT_MAX,
  NICKNAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  countChars,
} from "@/lib/types";

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

function pass<T>(value: T): Checked<T> {
  return { ok: true, value };
}

function reject<T>(error: string): Checked<T> {
  return { ok: false, error };
}

// Postgres text는 NUL을 저장할 수 없고 짝 없는 서로게이트는 깨진 문자가 된다.
// DB까지 보내면 500이 되므로 여기서 400으로 걸러낸다.
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const CONTROL_CHARS_EXCEPT_NEWLINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
// u 플래그는 코드 포인트 단위로 읽어 짝이 맞는 서로게이트(이모지)는 건너뛰고 짝 없는 것만 잡는다.
// lookbehind를 쓰지 않아 구형 Safari에서도 파싱된다.
const LONE_SURROGATE = /[\uD800-\uDFFF]/u;
const INVALID_CHARS = "사용할 수 없는 문자가 들어 있어요.";

function hasInvalidChars(value: string, allowNewline: boolean): boolean {
  const control = allowNewline ? CONTROL_CHARS_EXCEPT_NEWLINE : CONTROL_CHARS;
  return control.test(value) || LONE_SURROGATE.test(value);
}

export function checkNickname(input: unknown): Checked<string> {
  if (typeof input !== "string" || !input.trim())
    return reject("닉네임을 입력해 주세요.");
  const value = input.trim();
  if (hasInvalidChars(value, false)) return reject(`닉네임에 ${INVALID_CHARS}`);
  if (countChars(value) > NICKNAME_MAX)
    return reject(`닉네임은 ${NICKNAME_MAX}자 이하로 입력해 주세요.`);
  return pass(value);
}

export function checkContent(input: unknown): Checked<string> {
  if (typeof input !== "string" || !input.trim())
    return reject("오늘 배운 것을 입력해 주세요.");
  const value = input.trim();
  if (hasInvalidChars(value, true)) return reject(`내용에 ${INVALID_CHARS}`);
  if (countChars(value) > CONTENT_MAX)
    return reject(`내용은 ${CONTENT_MAX}자 이하로 입력해 주세요.`);
  return pass(value);
}

// 비밀번호는 공백도 그대로 의미가 있으므로 trim하지 않는다.
export function checkPassword(input: unknown): Checked<string> {
  if (typeof input !== "string" || input.length === 0)
    return reject("수정 비밀번호를 입력해 주세요.");
  if (hasInvalidChars(input, false))
    return reject(`수정 비밀번호에 ${INVALID_CHARS}`);
  const length = countChars(input);
  if (length < PASSWORD_MIN || length > PASSWORD_MAX)
    return reject(
      `수정 비밀번호는 ${PASSWORD_MIN}~${PASSWORD_MAX}자로 입력해 주세요.`,
    );
  return pass(input);
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

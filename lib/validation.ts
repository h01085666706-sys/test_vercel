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

export function checkNickname(input: unknown): Checked<string> {
  if (typeof input !== "string" || !input.trim())
    return reject("닉네임을 입력해 주세요.");
  const value = input.trim();
  if (countChars(value) > NICKNAME_MAX)
    return reject(`닉네임은 ${NICKNAME_MAX}자 이하로 입력해 주세요.`);
  return pass(value);
}

export function checkContent(input: unknown): Checked<string> {
  if (typeof input !== "string" || !input.trim())
    return reject("오늘 배운 것을 입력해 주세요.");
  const value = input.trim();
  if (countChars(value) > CONTENT_MAX)
    return reject(`내용은 ${CONTENT_MAX}자 이하로 입력해 주세요.`);
  return pass(value);
}

// 비밀번호는 공백도 그대로 의미가 있으므로 trim하지 않는다.
export function checkPassword(input: unknown): Checked<string> {
  if (typeof input !== "string" || input.length === 0)
    return reject("수정 비밀번호를 입력해 주세요.");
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

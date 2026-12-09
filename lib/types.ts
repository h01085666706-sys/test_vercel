export type TilPost = {
  id: string;
  nickname: string;
  content: string;
  created_at: string;
};

export const NICKNAME_MAX = 20;
export const CONTENT_MAX = 140;
export const PASSWORD_MIN = 4;
// DB 함수 create_post와 같은 상한. bcrypt는 72바이트까지만 쓰므로 과하게 길 필요가 없다.
export const PASSWORD_MAX = 64;

// DB의 char_length와 같은 기준(코드 포인트)으로 세야 이모지 길이가 어긋나지 않는다.
export function countChars(value: string): number {
  return [...value].length;
}

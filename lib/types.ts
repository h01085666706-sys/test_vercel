export type TilPost = {
  id: string;
  nickname: string;
  content: string;
  created_at: string;
};

export type CreatePostState = {
  ok: boolean;
  message: string;
};

export const NICKNAME_MAX = 20;
export const CONTENT_MAX = 140;

// DB의 char_length와 같은 기준(코드 포인트)으로 세야 이모지 길이가 어긋나지 않는다.
export function countChars(value: string): number {
  return [...value].length;
}

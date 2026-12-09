import { getSupabase } from "@/lib/supabase";
import type { TilPost } from "@/lib/types";

// Supabase 접근을 한 곳에 모아 API Route와 서버 컴포넌트가 함께 쓴다.
// 수정·삭제는 테이블 직접 접근이 막혀 있어 비밀번호를 확인하는 DB 함수(rpc)로만 한다.

const POST_COLUMNS = "id, nickname, content, created_at";
export const LIST_LIMIT = 50;

export type MutationStatus = "ok" | "not_found" | "forbidden";

export type CreateResult =
  | { ok: true; post: TilPost }
  | { ok: false; reason: "duplicate" };

export async function listPosts(): Promise<TilPost[]> {
  const { data, error } = await getSupabase()
    .from("til_posts")
    .select(POST_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data ?? [];
}

export async function getPost(id: string): Promise<TilPost | null> {
  const { data, error } = await getSupabase()
    .from("til_posts")
    .select(POST_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createPost(input: {
  nickname: string;
  content: string;
  password: string;
}): Promise<CreateResult> {
  const supabase = getSupabase();

  const { data: latest, error: latestError } = await supabase
    .from("til_posts")
    .select("nickname, content")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latestError) throw latestError;
  if (
    latest &&
    latest.nickname === input.nickname &&
    latest.content === input.content
  ) {
    return { ok: false, reason: "duplicate" };
  }

  const { data, error } = await supabase
    .rpc("create_post", {
      p_nickname: input.nickname,
      p_content: input.content,
      p_password: input.password,
    })
    .single<TilPost>();
  if (error) throw error;
  return { ok: true, post: data };
}

export async function updatePost(
  id: string,
  password: string,
  changes: { nickname?: string; content?: string },
): Promise<MutationStatus> {
  const { data, error } = await getSupabase().rpc("update_post", {
    p_id: id,
    p_password: password,
    p_nickname: changes.nickname ?? null,
    p_content: changes.content ?? null,
  });
  if (error) throw error;
  return toStatus(data);
}

export async function deletePost(
  id: string,
  password: string,
): Promise<MutationStatus> {
  const { data, error } = await getSupabase().rpc("delete_post", {
    p_id: id,
    p_password: password,
  });
  if (error) throw error;
  return toStatus(data);
}

function toStatus(value: unknown): MutationStatus {
  if (value === "ok" || value === "not_found" || value === "forbidden")
    return value;
  throw new Error(`예상하지 못한 DB 함수 응답: ${String(value)}`);
}

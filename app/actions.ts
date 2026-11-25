"use server";

import { refresh } from "next/cache";
import { getSupabase } from "@/lib/supabase";
import {
  CONTENT_MAX,
  NICKNAME_MAX,
  countChars,
  type CreatePostState,
} from "@/lib/types";

function fail(message: string): CreatePostState {
  return { ok: false, message };
}

export async function createPost(
  _prevState: CreatePostState,
  formData: FormData,
): Promise<CreatePostState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  if (!nickname) return fail("닉네임을 입력해 주세요.");
  if (!content) return fail("오늘 배운 것을 입력해 주세요.");
  if (countChars(nickname) > NICKNAME_MAX)
    return fail(`닉네임은 ${NICKNAME_MAX}자 이하로 입력해 주세요.`);
  if (countChars(content) > CONTENT_MAX)
    return fail(`내용은 ${CONTENT_MAX}자 이하로 입력해 주세요.`);

  try {
    const supabase = getSupabase();

    const { data: latest, error: latestError } = await supabase
      .from("til_posts")
      .select("nickname, content")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latestError) throw latestError;
    if (latest && latest.nickname === nickname && latest.content === content) {
      return fail("같은 내용을 연속으로 올릴 수 없어요.");
    }

    const { error } = await supabase
      .from("til_posts")
      .insert({ nickname, content });
    if (error) throw error;
  } catch (error) {
    console.error("til_posts 저장 실패:", error);
    return fail("저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  refresh();
  return { ok: true, message: "기록했어요!" };
}

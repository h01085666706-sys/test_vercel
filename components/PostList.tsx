import { io } from "next/cache";
import { getSupabase } from "@/lib/supabase";
import { formatRelativeTime } from "@/lib/formatRelativeTime";
import type { TilPost } from "@/lib/types";

const LIST_LIMIT = 50;

async function fetchPosts(): Promise<{ posts: TilPost[]; fetchedAt: number }> {
  const { data, error } = await getSupabase()
    .from("til_posts")
    .select("id, nickname, content, created_at")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return { posts: data ?? [], fetchedAt: Date.now() };
}

export default async function PostList() {
  // 목록은 요청마다 새로 읽어야 하므로 정적 프리렌더에서 제외한다.
  // try 밖에 둬야 프리렌더 중단 신호가 아래 catch에 잡히지 않는다.
  await io();

  let posts: TilPost[];
  let now: number;
  try {
    ({ posts, fetchedAt: now } = await fetchPosts());
  } catch (error) {
    console.error("til_posts 조회 실패:", error);
    return (
      <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
      </p>
    );
  }

  if (posts.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-zinc-500">
        아직 기록이 없어요. 첫 번째 한 줄을 남겨 보세요!
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200">
      {posts.map((post) => (
        <li key={post.id} className="py-3">
          <div className="flex items-baseline gap-2 text-sm">
            <span className="truncate font-semibold text-zinc-900">
              {post.nickname}
            </span>
            <time
              dateTime={post.created_at}
              className="shrink-0 text-xs text-zinc-500"
            >
              {formatRelativeTime(post.created_at, now)}
            </time>
          </div>
          <p className="mt-1 break-words whitespace-pre-wrap text-zinc-800">
            {post.content}
          </p>
        </li>
      ))}
    </ul>
  );
}

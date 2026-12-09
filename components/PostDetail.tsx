import { notFound } from "next/navigation";
import PostEditor from "@/components/PostEditor";
import { getPost } from "@/lib/posts";
import { formatRelativeTime } from "@/lib/formatRelativeTime";
import type { TilPost } from "@/lib/types";
import { isUuid } from "@/lib/validation";

async function fetchPost(
  id: string,
): Promise<{ post: TilPost | null; fetchedAt: number }> {
  return { post: await getPost(id), fetchedAt: Date.now() };
}

export default async function PostDetail({ id }: { id: string }) {
  if (!isUuid(id)) notFound();

  let post: TilPost | null;
  let now: number;
  try {
    ({ post, fetchedAt: now } = await fetchPost(id));
  } catch (error) {
    console.error(`til_posts 상세 조회 실패 (${id}):`, error);
    return (
      <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
      </p>
    );
  }
  if (!post) notFound();

  return (
    <article>
      <div className="flex items-baseline gap-2">
        <h1 className="truncate text-lg font-bold text-zinc-900">
          {post.nickname}
        </h1>
        <time dateTime={post.created_at} className="shrink-0 text-sm text-zinc-500">
          {formatRelativeTime(post.created_at, now)}
        </time>
      </div>
      <p className="mt-3 break-words whitespace-pre-wrap text-lg text-zinc-800">
        {post.content}
      </p>
      <PostEditor post={post} />
    </article>
  );
}

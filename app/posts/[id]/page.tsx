import { Suspense } from "react";
import Link from "next/link";
import PostDetail from "@/components/PostDetail";

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← 목록으로
      </Link>
      <section className="mt-4">
        {/* Cache Components에서 params는 요청 시점 데이터라 Suspense 안에서 읽어야 한다. */}
        <Suspense
          fallback={
            <p className="py-8 text-center text-sm text-zinc-500">불러오는 중…</p>
          }
        >
          {params.then(({ id }) => (
            <PostDetail id={id} />
          ))}
        </Suspense>
      </section>
    </main>
  );
}

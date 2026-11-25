import { Suspense } from "react";
import PostForm from "@/components/PostForm";
import PostList from "@/components/PostList";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold text-zinc-900">📝 오늘 배운 한 줄</h1>
      <p className="mt-1 text-sm text-zinc-500">
        하루에 하나, 배운 것을 한 줄로 남겨요.
      </p>

      <section className="mt-6 rounded-xl border border-zinc-200 p-4">
        <PostForm />
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-sm font-semibold text-zinc-600">최근 기록</h2>
        <Suspense
          fallback={
            <p className="py-8 text-center text-sm text-zinc-500">
              불러오는 중…
            </p>
          }
        >
          <PostList />
        </Suspense>
      </section>
    </main>
  );
}

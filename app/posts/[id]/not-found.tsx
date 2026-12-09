import Link from "next/link";

export default function PostNotFound() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-16 text-center">
      <h1 className="text-lg font-bold text-zinc-900">글을 찾을 수 없어요</h1>
      <p className="mt-2 text-sm text-zinc-500">
        삭제되었거나 주소가 잘못되었을 수 있어요.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-zinc-900 px-5 py-2 font-medium text-white hover:bg-zinc-700"
      >
        목록으로
      </Link>
    </main>
  );
}

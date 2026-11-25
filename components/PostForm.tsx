"use client";

import { useActionState, useState } from "react";
import { createPost } from "@/app/actions";
import {
  CONTENT_MAX,
  NICKNAME_MAX,
  countChars,
  type CreatePostState,
} from "@/lib/types";

const initialState: CreatePostState = { ok: false, message: "" };

export default function PostForm() {
  const [nickname, setNickname] = useState("");
  const [content, setContent] = useState("");

  const [state, formAction, pending] = useActionState(
    async (prevState: CreatePostState, formData: FormData) => {
      const result = await createPost(prevState, formData);
      // 닉네임은 다음 글에도 쓰도록 남기고 내용만 비운다.
      if (result.ok) setContent("");
      return result;
    },
    initialState,
  );

  const contentLength = countChars(content);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-zinc-700">닉네임</span>
        <input
          name="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={NICKNAME_MAX}
          placeholder={`최대 ${NICKNAME_MAX}자`}
          autoComplete="nickname"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex justify-between text-sm font-medium text-zinc-700">
          오늘 배운 것
          <span
            className={
              contentLength > CONTENT_MAX ? "text-red-600" : "text-zinc-400"
            }
          >
            {contentLength}/{CONTENT_MAX}
          </span>
        </span>
        <textarea
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={CONTENT_MAX * 2}
          rows={3}
          placeholder="오늘 배운 것을 한 줄로 남겨 보세요"
          className="resize-none rounded-lg border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-zinc-900 px-5 py-2 font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-400"
        >
          {pending ? "저장 중…" : "남기기"}
        </button>
        <p
          aria-live="polite"
          className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}

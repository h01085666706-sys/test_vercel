"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import ContentField from "@/components/ContentField";
import { callApi } from "@/lib/apiClient";
import { NICKNAME_MAX, PASSWORD_MAX, PASSWORD_MIN, type TilPost } from "@/lib/types";
import { checkContent, checkNickname, checkPassword } from "@/lib/validation";

type FormState = { ok: boolean; message: string };

const initialState: FormState = { ok: false, message: "" };

const inputClass =
  "rounded-lg border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none";

export default function PostForm() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [content, setContent] = useState("");
  const [password, setPassword] = useState("");

  const [state, formAction, pending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      // 서버(API)에서도 똑같이 검증하지만, 미리 걸러 왕복을 줄인다.
      const checkedNickname = checkNickname(formData.get("nickname"));
      if (!checkedNickname.ok) return { ok: false, message: checkedNickname.error };
      const checkedContent = checkContent(formData.get("content"));
      if (!checkedContent.ok) return { ok: false, message: checkedContent.error };
      const checkedPassword = checkPassword(formData.get("password"));
      if (!checkedPassword.ok) return { ok: false, message: checkedPassword.error };

      const result = await callApi<TilPost>("/api/posts", "POST", {
        nickname: checkedNickname.value,
        content: checkedContent.value,
        password: checkedPassword.value,
      });
      if (!result.ok) return { ok: false, message: result.error };

      // 닉네임은 다음 글에도 쓰도록 남기고 내용·비밀번호만 비운다.
      setContent("");
      setPassword("");
      router.refresh();
      return { ok: true, message: "기록했어요!" };
    },
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-zinc-700">닉네임</span>
          <input
            name="nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={NICKNAME_MAX * 2}
            placeholder={`최대 ${NICKNAME_MAX}자`}
            autoComplete="nickname"
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-zinc-700">수정 비밀번호</span>
          <input
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={PASSWORD_MAX * 2}
            placeholder={`${PASSWORD_MIN}자 이상 (수정·삭제할 때 필요)`}
            autoComplete="new-password"
            className={inputClass}
          />
        </label>
      </div>

      <ContentField value={content} onChange={setContent} />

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

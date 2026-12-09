"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import ContentField from "@/components/ContentField";
import { callApi } from "@/lib/apiClient";
import { NICKNAME_MAX, PASSWORD_MAX, type TilPost } from "@/lib/types";
import { checkContent, checkNickname, checkPassword } from "@/lib/validation";

type Mode = "idle" | "edit" | "delete";
type Message = { ok: boolean; text: string } | null;

const inputClass =
  "rounded-lg border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none";
const primaryButton =
  "rounded-lg px-5 py-2 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:bg-zinc-400";
const secondaryButton =
  "rounded-lg border border-zinc-300 px-5 py-2 font-medium text-zinc-700 transition-colors hover:bg-zinc-50";

export default function PostEditor({ post }: { post: TilPost }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("idle");
  const [nickname, setNickname] = useState(post.nickname);
  const [content, setContent] = useState(post.content);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setMessage(null);
    setPassword("");
    setNickname(post.nickname);
    setContent(post.content);
  }

  function showError(text: string) {
    setMessage({ ok: false, text });
  }

  async function handleEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checkedNickname = checkNickname(nickname);
    if (!checkedNickname.ok) return showError(checkedNickname.error);
    const checkedContent = checkContent(content);
    if (!checkedContent.ok) return showError(checkedContent.error);
    const checkedPassword = checkPassword(password);
    if (!checkedPassword.ok) return showError(checkedPassword.error);

    setPending(true);
    const result = await callApi<TilPost>(`/api/posts/${post.id}`, "PATCH", {
      password: checkedPassword.value,
      nickname: checkedNickname.value,
      content: checkedContent.value,
    });
    setPending(false);
    if (!result.ok) return showError(result.error);

    setMode("idle");
    setPassword("");
    setMessage({ ok: true, text: "수정했어요." });
    router.refresh();
  }

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checkedPassword = checkPassword(password);
    if (!checkedPassword.ok) return showError(checkedPassword.error);
    if (!window.confirm("정말 삭제할까요? 삭제한 글은 되돌릴 수 없어요.")) return;

    setPending(true);
    const result = await callApi<{ id: string }>(
      `/api/posts/${post.id}`,
      "DELETE",
      { password: checkedPassword.value },
    );
    setPending(false);
    if (!result.ok) return showError(result.error);

    router.push("/");
    router.refresh();
  }

  const passwordField = (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium text-zinc-700">수정 비밀번호</span>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        maxLength={PASSWORD_MAX * 2}
        placeholder="글을 쓸 때 정한 비밀번호"
        autoComplete="current-password"
        className={inputClass}
      />
    </label>
  );

  const messageLine = (
    <p
      aria-live="polite"
      className={`text-sm ${message?.ok ? "text-green-700" : "text-red-600"}`}
    >
      {message?.text}
    </p>
  );

  if (mode === "edit") {
    return (
      <form
        onSubmit={handleEdit}
        className="mt-6 flex flex-col gap-3 rounded-xl border border-zinc-200 p-4"
      >
        <h2 className="text-sm font-semibold text-zinc-600">글 수정</h2>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-zinc-700">닉네임</span>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={NICKNAME_MAX * 2}
            className={inputClass}
          />
        </label>
        <ContentField value={content} onChange={setContent} label="내용" />
        {passwordField}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className={`${primaryButton} bg-zinc-900 hover:bg-zinc-700`}
          >
            {pending ? "저장 중…" : "저장"}
          </button>
          <button type="button" onClick={() => switchMode("idle")} className={secondaryButton}>
            취소
          </button>
        </div>
        {messageLine}
      </form>
    );
  }

  if (mode === "delete") {
    return (
      <form
        onSubmit={handleDelete}
        className="mt-6 flex flex-col gap-3 rounded-xl border border-red-200 p-4"
      >
        <h2 className="text-sm font-semibold text-red-700">글 삭제</h2>
        {passwordField}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className={`${primaryButton} bg-red-600 hover:bg-red-500`}
          >
            {pending ? "삭제 중…" : "삭제하기"}
          </button>
          <button type="button" onClick={() => switchMode("idle")} className={secondaryButton}>
            취소
          </button>
        </div>
        {messageLine}
      </form>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => switchMode("edit")} className={secondaryButton}>
          수정
        </button>
        <button
          type="button"
          onClick={() => switchMode("delete")}
          className={`${secondaryButton} text-red-600`}
        >
          삭제
        </button>
      </div>
      {messageLine}
    </div>
  );
}

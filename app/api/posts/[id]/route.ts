import {
  deletePost,
  getPost,
  updatePost,
  type MutationStatus,
} from "@/lib/posts";
import { fail, ok, readJsonObject, serverError } from "@/lib/http";
import {
  checkContent,
  checkNickname,
  checkPassword,
  isUuid,
} from "@/lib/validation";

type Context = RouteContext<"/api/posts/[id]">;

const NOT_FOUND = "글을 찾을 수 없어요.";
const INVALID_ID = "글 ID 형식이 올바르지 않아요.";

// DB 함수 결과 중 실패만 HTTP 오류로 바꾼다. 성공이면 null.
function statusError(status: MutationStatus): Response | null {
  if (status === "not_found") return fail(404, NOT_FOUND);
  if (status === "forbidden")
    return fail(
      403,
      "비밀번호가 맞지 않아요. (비밀번호 없이 쓴 예전 글은 수정·삭제할 수 없어요.)",
    );
  return null;
}

export async function GET(_request: Request, ctx: Context) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail(400, INVALID_ID);
  try {
    const post = await getPost(id);
    if (!post) return fail(404, NOT_FOUND);
    return ok(post);
  } catch (error) {
    return serverError(`GET /api/posts/${id} 실패:`, error);
  }
}

export async function PATCH(request: Request, ctx: Context) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail(400, INVALID_ID);

  const body = await readJsonObject(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않아요 (JSON 객체 필요).");

  const password = checkPassword(body.password);
  if (!password.ok) return fail(400, password.error);

  // PATCH: 보낸 필드만 바꾼다. 둘 다 없으면 바꿀 것이 없으므로 400.
  const changes: { nickname?: string; content?: string } = {};
  if (body.nickname !== undefined) {
    const nickname = checkNickname(body.nickname);
    if (!nickname.ok) return fail(400, nickname.error);
    changes.nickname = nickname.value;
  }
  if (body.content !== undefined) {
    const content = checkContent(body.content);
    if (!content.ok) return fail(400, content.error);
    changes.content = content.value;
  }
  if (changes.nickname === undefined && changes.content === undefined)
    return fail(400, "수정할 닉네임이나 내용을 보내 주세요.");

  try {
    const status = await updatePost(id, password.value, changes);
    const error = statusError(status);
    if (error) return error;
    const post = await getPost(id);
    return post ? ok(post) : fail(404, NOT_FOUND);
  } catch (error) {
    return serverError(`PATCH /api/posts/${id} 실패:`, error);
  }
}

export async function DELETE(request: Request, ctx: Context) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail(400, INVALID_ID);

  const body = await readJsonObject(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않아요 (JSON 객체 필요).");

  const password = checkPassword(body.password);
  if (!password.ok) return fail(400, password.error);

  try {
    const status = await deletePost(id, password.value);
    return statusError(status) ?? ok({ id });
  } catch (error) {
    return serverError(`DELETE /api/posts/${id} 실패:`, error);
  }
}

import { createPost, listPosts } from "@/lib/posts";
import { fail, ok, readJsonObject, serverError } from "@/lib/http";
import { checkContent, checkNickname, checkPassword } from "@/lib/validation";

export async function GET() {
  try {
    return ok(await listPosts());
  } catch (error) {
    return serverError("GET /api/posts 실패:", error);
  }
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않아요 (JSON 객체 필요).");

  const nickname = checkNickname(body.nickname);
  if (!nickname.ok) return fail(400, nickname.error);
  const content = checkContent(body.content);
  if (!content.ok) return fail(400, content.error);
  const password = checkPassword(body.password);
  if (!password.ok) return fail(400, password.error);

  try {
    const result = await createPost({
      nickname: nickname.value,
      content: content.value,
      password: password.value,
    });
    if (!result.ok) return fail(400, "같은 내용을 연속으로 올릴 수 없어요.");
    return ok(result.post, 201);
  } catch (error) {
    return serverError("POST /api/posts 실패:", error);
  }
}

// API Route 공용 응답 형식: 성공 { data }, 실패 { error }
export function ok(data: unknown, status = 200): Response {
  return Response.json({ data }, { status });
}

export function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

export function serverError(context: string, error: unknown): Response {
  // 상세 원인은 서버 로그에만 남기고 사용자에게는 일반 메시지만 보낸다.
  console.error(context, error);
  return fail(500, "서버 오류가 발생했어요. 잠시 후 다시 시도해 주세요.");
}

export async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body))
      return body as Record<string, unknown>;
    return null;
  } catch {
    return null;
  }
}

// 브라우저에서 /api/* 를 부르는 공용 함수. 서버의 { data } / { error } 형식을 그대로 풀어 준다.
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function callApi<T>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await response.json().catch(() => null)) as {
      data?: T;
      error?: string;
    } | null;
    if (response.ok && json && "data" in json)
      return { ok: true, data: json.data as T };
    return {
      ok: false,
      error: json?.error ?? `요청에 실패했어요. (${response.status})`,
    };
  } catch {
    return { ok: false, error: "네트워크 오류가 발생했어요. 연결을 확인해 주세요." };
  }
}

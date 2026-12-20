export interface ApiResult<T> {
  status: number;
  data: T;
}

export async function postJson<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json()) as T };
}

export async function getJson<T>(url: string): Promise<ApiResult<T>> {
  const res = await fetch(url);
  return { status: res.status, data: (await res.json()) as T };
}

export async function api<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  const data = await response?.json().catch(() => null);
  // An expired or revoked session sends the user back to sign in.
  if (response?.status === 401 && !url.startsWith("/api/auth/")) location.replace("/login");
  if (!response?.ok) throw new Error(data?.error ?? "ติดต่อ server ไม่สำเร็จ");
  return data as T;
}

import { API_URL } from "./config";

let token: string | null = null;
export function setAuthToken(t: string | null) {
  token = t;
}

export async function api<T = any>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string>),
  };
  if (token) headers.authorization = `Bearer ${token}`;

  let body = init.body;
  if (init.json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(init.json);
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers, body });
  } catch {
    throw new Error("تعذّر الاتصال بالخادم. تأكد من تشغيل السيرفر وعنوان IP.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.error ?? `خطأ ${res.status}`);
  return data as T;
}

export interface UploadedMedia {
  id: string;
  type: "IMAGE" | "VIDEO" | "DOCUMENT";
  fileName: string | null;
  url: string;
}

/** Upload a picked file (image/video/document) to the /media endpoint. */
export async function uploadMedia(file: {
  uri: string;
  name: string;
  type: string;
}): Promise<UploadedMedia> {
  const fd = new FormData();
  // React Native FormData accepts a { uri, name, type } object for files.
  fd.append("file", { uri: file.uri, name: file.name, type: file.type } as any);

  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}/media`, { method: "POST", headers, body: fd });
  } catch {
    throw new Error("تعذّر رفع الملف. تحقق من الاتصال بالخادم.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.error ?? "فشل الرفع");
  return data as UploadedMedia;
}

export { API_URL };

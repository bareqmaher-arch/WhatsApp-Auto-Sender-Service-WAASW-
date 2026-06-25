import type {
  SessionState,
  WaContact,
  WaGroupInfo,
  OutgoingMedia,
} from "./types.js";

/** Thin typed client for the wa-gateway internal API. */
export class GatewayClient {
  constructor(
    private baseUrl: string,
    private internalToken: string,
  ) {}

  private async req<T>(path: string, init?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      "x-internal-token": this.internalToken,
      ...((init?.headers as Record<string, string>) ?? {}),
    };
    // Only declare a JSON content-type when we actually send a body, otherwise
    // Fastify rejects the empty-body POST (FST_ERR_CTP_EMPTY_JSON_BODY).
    if (init?.body != null) headers["content-type"] = "application/json";

    const res = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`gateway ${path} -> ${res.status}: ${text}`);
    }
    return (await res.json()) as T;
  }

  state(userId: string) {
    return this.req<SessionState>(`/sessions/${userId}/state`);
  }
  connect(userId: string) {
    return this.req<SessionState>(`/sessions/${userId}/connect`, { method: "POST" });
  }
  disconnect(userId: string) {
    return this.req<{ ok: boolean }>(`/sessions/${userId}/disconnect`, { method: "POST" });
  }
  logout(userId: string) {
    return this.req<{ ok: boolean }>(`/sessions/${userId}/logout`, { method: "POST" });
  }
  pair(userId: string, phoneNumber: string) {
    return this.req<{ code: string }>(`/sessions/${userId}/pair`, {
      method: "POST",
      body: JSON.stringify({ phoneNumber }),
    });
  }
  contacts(userId: string) {
    return this.req<WaContact[]>(`/sessions/${userId}/contacts`);
  }
  groups(userId: string) {
    return this.req<WaGroupInfo[]>(`/sessions/${userId}/groups`);
  }
  send(userId: string, payload: { jid: string; body?: string | null; media?: OutgoingMedia | null }) {
    return this.req<{ ok: boolean; error?: string }>(`/sessions/${userId}/send`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
}

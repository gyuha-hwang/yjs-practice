/// <reference types="vite/client" />

export function getCollabWsUrl(): string {
  const url = import.meta.env.VITE_YJS_WS_URL as string | undefined;
  return url ?? "ws://localhost:1234";
}



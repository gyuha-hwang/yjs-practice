import React from "react";
import type { ConnectionStatus } from "../../yjs/types";

export function ConnectionBanner({ status }: { status: ConnectionStatus }): React.JSX.Element | null {
  if (status === "connected") return null;
  const color =
    status === "connecting" ? "#b07d00" : status === "disconnected" ? "#b00020" : "#b00020";
  const bg =
    status === "connecting" ? "rgba(255, 200, 0, 0.08)" : "rgba(255, 0, 0, 0.06)";
  const text =
    status === "connecting"
      ? "서버에 연결 중입니다…"
      : status === "disconnected"
        ? "연결이 끊어졌습니다. 자동 재시도 중…"
        : "연결 오류가 발생했습니다.";
  return (
    <div
      style={{
        margin: "8px 0",
        padding: "8px 12px",
        borderRadius: 8,
        background: bg,
        color,
        border: `1px solid ${color}33`,
        fontSize: 13
      }}
    >
      {text}
    </div>
  );
}



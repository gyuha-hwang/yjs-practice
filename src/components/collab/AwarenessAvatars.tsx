import React from "react";
import type { UserAwareness } from "../../yjs/types";

interface AwarenessAvatarsProps {
  users: UserAwareness[];
}

export function AwarenessAvatars(props: AwarenessAvatarsProps): React.JSX.Element {
  const { users } = props;
  if (users.length === 0) return <div style={{ color: "#777" }}>접속자 없음</div>;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {users.map((u) => (
        <div key={u.userId} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              background: u.color,
              boxShadow: "0 0 0 1px rgba(0,0,0,0.1)"
            }}
            title={u.displayName}
          />
          <span style={{ fontSize: 12, color: "#333" }}>
            {u.displayName} <span style={{ color: "#999" }}>({u.role})</span>
          </span>
        </div>
      ))}
    </div>
  );
}



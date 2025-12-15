export type UserRole = "doctor" | "assistant" | "esth" | "admin" | "unknown";

export interface UserAwareness {
  userId: string;
  displayName: string;
  role: UserRole;
  color: string;
  cursor?: {
    from: number;
    to: number;
  };
}

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

export interface ChartMeta {
  orgId: string;
  customerId: string;
  scheduleId: string;
  updatedAt: number;
}

export interface ChartFlags {
  readOnly: boolean;
  lockedBy: string | null;
  lockReason: string | null;
}



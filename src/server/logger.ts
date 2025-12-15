/**
 * 로깅 유틸리티
 * 타임스탬프와 로그 레벨을 포함한 구조화된 로깅
 */

export type LogLevel = "info" | "warn" | "error" | "debug";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: unknown;
}

function formatTimestamp(): string {
  return new Date().toISOString();
}

function formatLog(entry: LogEntry): string {
  const { timestamp, level, message, data } = entry;
  const levelColor = {
    info: "\x1b[36m", // cyan
    warn: "\x1b[33m", // yellow
    error: "\x1b[31m", // red
    debug: "\x1b[90m" // gray
  }[level];
  const reset = "\x1b[0m";
  const levelStr = level.toUpperCase().padEnd(5);
  const dataStr = data ? ` ${JSON.stringify(data)}` : "";
  return `${levelColor}[${timestamp}] ${levelStr}${reset} ${message}${dataStr}`;
}

export const logger = {
  info(message: string, data?: unknown): void {
    console.log(formatLog({ timestamp: formatTimestamp(), level: "info", message, data }));
  },
  warn(message: string, data?: unknown): void {
    console.warn(formatLog({ timestamp: formatTimestamp(), level: "warn", message, data }));
  },
  error(message: string, data?: unknown): void {
    console.error(formatLog({ timestamp: formatTimestamp(), level: "error", message, data }));
  },
  debug(message: string, data?: unknown): void {
    if (process.env.DEBUG === "true") {
      console.log(formatLog({ timestamp: formatTimestamp(), level: "debug", message, data }));
    }
  }
};


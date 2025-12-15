#!/usr/bin/env node

/**
 * Yjs WebSocket 서버 (로깅 기능 포함)
 * y-websocket의 setupWSConnection을 사용하되, 연결/메시지/에러에 대한 로깅 추가
 */

import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import { createRequire } from "module";
import { logger } from "./logger.js";

// y-websocket은 CommonJS로 작성되어 있어 createRequire 사용
// package.json의 exports에 "./bin/utils"가 정의되어 있음
const require = createRequire(import.meta.url);
const { setupWSConnection } = require("y-websocket/bin/utils");

const host = process.env.HOST || "0.0.0.0";
const port = Number(process.env.PORT || 1234);

const server = createServer((request, response) => {
  logger.debug("HTTP 요청", { method: request.method, url: request.url });
  response.writeHead(200, { "Content-Type": "text/plain" });
  response.end("okay");
});

const wss = new WebSocketServer({ noServer: true });

// WebSocket 연결 이벤트
wss.on("connection", (ws, request) => {
  const docId = request.url?.split("?")[0]?.slice(1) || "unknown";
  const clientIp = request.socket.remoteAddress || "unknown";
  const clientPort = request.socket.remotePort || 0;

  logger.info("WebSocket 연결 수립", {
    docId,
    clientIp: `${clientIp}:${clientPort}`,
    protocol: ws.protocol || "none"
  });

  // y-websocket의 setupWSConnection을 먼저 호출 (내부적으로 이벤트 핸들러 등록)
  setupWSConnection(ws, request);

  // setupWSConnection 이후에 로깅 이벤트 등록 (여러 핸들러가 모두 실행됨)
  // 메시지 수신 로깅 (기존 핸들러와 함께 실행됨)
  ws.on("message", (data: Buffer) => {
    logger.debug("메시지 수신", {
      docId,
      size: data.length,
      type: data instanceof Buffer ? "binary" : typeof data
    });
  });

  // 연결 종료 로깅 (기존 핸들러와 함께 실행됨)
  ws.on("close", (code: number, reason: Buffer) => {
    logger.info("WebSocket 연결 종료", {
      docId,
      code,
      reason: reason.toString() || "none",
      clientIp: `${clientIp}:${clientPort}`
    });
  });

  // 에러 로깅
  ws.on("error", (error: Error) => {
    logger.error("WebSocket 에러", {
      docId,
      error: error.message,
      stack: error.stack,
      clientIp: `${clientIp}:${clientPort}`
    });
  });
});

// HTTP 업그레이드 이벤트
server.on("upgrade", (request, socket, head) => {
  const docId = request.url?.split("?")[0]?.slice(1) || "unknown";
  logger.debug("HTTP 업그레이드 요청", {
    docId,
    headers: request.headers
  });

  const handleAuth = (ws: WebSocket) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (wss as any).emit("connection", ws, request);
  };

  wss.handleUpgrade(request, socket, head, handleAuth);
});

// 서버 시작
server.listen(port, host, () => {
  logger.info("Yjs WebSocket 서버 시작", {
    host,
    port,
    url: `ws://${host === "0.0.0.0" ? "localhost" : host}:${port}`
  });
});

// 종료 시그널 처리
process.on("SIGINT", () => {
  logger.info("서버 종료 중...");
  wss.close(() => {
    server.close(() => {
      logger.info("서버 종료 완료");
      process.exit(0);
    });
  });
});

process.on("SIGTERM", () => {
  logger.info("서버 종료 중...");
  wss.close(() => {
    server.close(() => {
      logger.info("서버 종료 완료");
      process.exit(0);
    });
  });
});


import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { ConnectionStatus, UserAwareness } from "./types";
import { ensureChartDocStructure, parseChartDocId } from "./doc";
import { getCollabWsUrl } from "../lib/env";

type Listener = () => void;

export class CollabClient {
  readonly docId: string;
  readonly doc: Y.Doc;
  readonly provider: WebsocketProvider;
  private status: ConnectionStatus = "connecting";
  private statusListeners: Set<Listener> = new Set();

  constructor(docId: string, selfAwareness: UserAwareness) {
    this.docId = docId;
    this.doc = new Y.Doc();
    const wsUrl = getCollabWsUrl();

    this.provider = new WebsocketProvider(wsUrl, docId, this.doc, {
      connect: true
    });

    // Awareness: set self
    this.provider.awareness.setLocalState(selfAwareness);

    // Init doc structure according to our schema
    ensureChartDocStructure(this.doc);
    const meta = parseChartDocId(docId);
    if (meta) {
      const metaMap = this.doc.getMap("meta");
      metaMap.set("orgId", meta.orgId);
      metaMap.set("customerId", meta.customerId);
      metaMap.set("scheduleId", meta.scheduleId);
    }

    // Connection status handling
    const onStatus = (event: { status: "connected" | "disconnected" }) => {
      this.status = event.status === "connected" ? "connected" : "disconnected";
      this.emitStatus();
    };
    this.provider.on("status", onStatus);
    this.provider.on("sync", (isSynced: boolean) => {
      this.status = isSynced ? "connected" : "connecting";
      this.emitStatus();
    });
    this.provider.on("connection-close", () => {
      this.status = "disconnected";
      this.emitStatus();
    });
    this.provider.on("connection-error", () => {
      this.status = "error";
      this.emitStatus();
    });
  }

  getConnectionStatus(): ConnectionStatus {
    return this.status;
  }
  onConnectionStatusChange(listener: Listener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }
  private emitStatus(): void {
    for (const fn of this.statusListeners) fn();
  }

  destroy(): void {
    this.provider.destroy();
    this.doc.destroy();
    this.statusListeners.clear();
  }
}



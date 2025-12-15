import * as Y from "yjs";
import { ChartFlags, ChartMeta } from "./types";

export function ensureChartDocStructure(doc: Y.Doc): void {
  doc.getText("content");
  const meta = doc.getMap("meta");
  if (meta.size === 0) {
    meta.set("orgId", "");
    meta.set("customerId", "");
    meta.set("scheduleId", "");
    meta.set("updatedAt", Date.now());
  }
  const flags = doc.getMap("flags");
  if (flags.size === 0) {
    flags.set("readOnly", false);
    flags.set("lockedBy", null);
    flags.set("lockReason", null);
  }
  const chart = doc.getMap("chart");
  if (!chart.has("title")) chart.set("title", "Untitled");
  if (!chart.has("type")) chart.set("type", "line");
  if (!chart.has("labels")) chart.set("labels", new Y.Array<string>());
  if (!chart.has("data")) chart.set("data", new Y.Array<number>());
}

export function getText(doc: Y.Doc, key: string): Y.Text {
  return doc.getText(key);
}
export function getMap<T>(doc: Y.Doc, key: string): Y.Map<T> {
  return doc.getMap<T>(key);
}
export function getArray<T>(map: Y.Map<unknown>, key: string): Y.Array<T> {
  const value = map.get(key);
  if (value instanceof Y.Array) return value as Y.Array<T>;
  const arr = new Y.Array<T>();
  map.set(key, arr);
  return arr;
}


export function parseChartDocId(docId: string): { orgId: string; customerId: string; scheduleId: string } | null {
  // format: chart:{ORGID}:{CUSTOMERID}:{SCHEDULEID}
  const parts = docId.split(":");
  if (parts.length !== 4 || parts[0] !== "chart") return null;
  const [, orgId, customerId, scheduleId] = parts;
  return { orgId, customerId, scheduleId };
}



import React from "react";
import * as Y from "yjs";
import { CollabClient } from "../yjs/CollabClient";
import type { UserAwareness } from "../yjs/types";
import { AwarenessAvatars } from "../components/collab/AwarenessAvatars";
import { ConnectionBanner } from "../components/collab/ConnectionBanner";
import { Chart, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from "chart.js";
import { Line, Bar } from "react-chartjs-2";

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const demoNames = ["Dr. Kim", "Dr. Lee", "Nurse Park", "Staff Choi", "Assist Yun"];
const demoColors = ["#ff6b6b", "#4dabf7", "#63e6be", "#ffd43b", "#845ef7", "#e599f7"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function makeSelfAwareness(): UserAwareness {
  return {
    userId: Math.random().toString(36).slice(2),
    displayName: pick(demoNames),
    role: "unknown",
    color: pick(demoColors)
  };
}

interface ChartCollabEditorProps {
  docId: string;
}

export function ChartCollabEditor(props: ChartCollabEditorProps): React.JSX.Element {
  const { docId } = props;
  const [client] = React.useState(() => new CollabClient(docId, makeSelfAwareness()));
  const [status, setStatus] = React.useState(client.getConnectionStatus());
  const [users, setUsers] = React.useState<UserAwareness[]>([]);
  const chartMapRef = React.useRef<Y.Map<unknown>>(client.doc.getMap("chart"));
  const labelsRef = React.useRef<Y.Array<string>>(chartMapRef.current.get("labels") as Y.Array<string>);
  const dataRef = React.useRef<Y.Array<number>>(chartMapRef.current.get("data") as Y.Array<number>);

  const [title, setTitle] = React.useState<string>(String(chartMapRef.current.get("title") ?? "Untitled"));
  const [chartType, setChartType] = React.useState<"line" | "bar">(
    (chartMapRef.current.get("type") as "line" | "bar") ?? "line"
  );
  const [labels, setLabels] = React.useState<string[]>(labelsRef.current.toArray());
  const [values, setValues] = React.useState<number[]>(dataRef.current.toArray());

  // connection status subscription
  React.useEffect(() => {
    return client.onConnectionStatusChange(() => setStatus(client.getConnectionStatus()));
  }, [client]);

  // awareness subscription
  React.useEffect(() => {
    const awareness = client.provider.awareness;
    const handleChange = () => {
      const states = Array.from(awareness.getStates().values()) as UserAwareness[];
      setUsers(states);
    };
    awareness.on("change", handleChange);
    handleChange();
    return () => {
      awareness.off("change", handleChange);
    };
  }, [client]);

  // yjs content subscriptions
  React.useEffect(() => {
    const onChartMapEvent = () => {
      const t = String(chartMapRef.current.get("title") ?? "Untitled");
      const tp = (chartMapRef.current.get("type") as "line" | "bar") ?? "line";
      setTitle(t);
      setChartType(tp);
    };
    const onLabels = () => setLabels(labelsRef.current.toArray());
    const onValues = () => setValues(dataRef.current.toArray());

    chartMapRef.current.observe(onChartMapEvent);
    labelsRef.current.observe(onLabels);
    dataRef.current.observe(onValues);
    return () => {
      chartMapRef.current.unobserve(onChartMapEvent);
      labelsRef.current.unobserve(onLabels);
      dataRef.current.unobserve(onValues);
    };
  }, []);

  // helpers
  const updateUpdatedAt = React.useCallback(() => {
    const meta = client.doc.getMap("meta");
    meta.set("updatedAt", Date.now());
  }, [client]);

  const addPoint = React.useCallback(() => {
    const nextIndex = labelsRef.current.length;
    const label = `P${nextIndex + 1}`;
    const value = Math.round(Math.random() * 100);
    labelsRef.current.push([label]);
    dataRef.current.push([value]);
    updateUpdatedAt();
  }, [updateUpdatedAt]);

  const removeLastPoint = React.useCallback(() => {
    if (labelsRef.current.length === 0) return;
    labelsRef.current.delete(labelsRef.current.length - 1, 1);
    dataRef.current.delete(dataRef.current.length - 1, 1);
    updateUpdatedAt();
  }, [updateUpdatedAt]);

  const handleTitleChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      chartMapRef.current.set("title", e.target.value);
      updateUpdatedAt();
    },
    [updateUpdatedAt]
  );

  const handleTypeChange = React.useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const v = e.target.value === "bar" ? "bar" : "line";
      chartMapRef.current.set("type", v);
      updateUpdatedAt();
    },
    [updateUpdatedAt]
  );

  const data = React.useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: "Values",
          data: values,
          borderColor: "#4dabf7",
          backgroundColor: "rgba(77, 171, 247, 0.3)"
        }
      ]
    }),
    [labels, values]
  );

  const options = React.useMemo(
    () => ({
      responsive: true,
      plugins: {
        legend: { position: "top" as const },
        title: { display: true, text: title }
      }
    }),
    [title]
  );

  React.useEffect(() => {
    return () => {
      client.destroy();
    };
  }, [client]);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <ConnectionBanner status={status} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          justifyContent: "space-between",
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input
            value={title}
            onChange={handleTitleChange}
            placeholder="차트 제목"
            style={{
              padding: "8px 10px",
              border: "1px solid #ddd",
              borderRadius: 8,
              minWidth: 220
            }}
          />
          <select
            value={chartType}
            onChange={handleTypeChange}
            style={{ padding: "8px 10px", border: "1px solid #ddd", borderRadius: 8 }}
          >
            <option value="line">Line</option>
            <option value="bar">Bar</option>
          </select>
          <button
            onClick={addPoint}
            style={{
              padding: "8px 12px",
              border: "1px solid #ddd",
              borderRadius: 8,
              background: "#f8f9fa",
              cursor: "pointer"
            }}
          >
            데이터 추가
          </button>
          <button
            onClick={removeLastPoint}
            style={{
              padding: "8px 12px",
              border: "1px solid #ddd",
              borderRadius: 8,
              background: "#fff5f5",
              cursor: "pointer"
            }}
          >
            마지막 삭제
          </button>
        </div>
        <AwarenessAvatars users={users} />
      </div>

      <div style={{ background: "#fff", border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
        {chartType === "line" ? <Line data={data} options={options} /> : <Bar data={data} options={options} />}
      </div>
    </div>
  );
}



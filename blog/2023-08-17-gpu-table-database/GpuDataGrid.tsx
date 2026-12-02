import React from "react";

import DataGrid, {
  dataGridStyles,
  type GridColDef,
} from "../../src/components/DataGrid";
import compareStringNumbers from "../../src/utils/compareStringNumbers";
import { parseNumericValue } from "../../src/utils/numericRegex";

export type GpuRecord = Record<string, string | number | null>;

const FPS_FIELDS = [
  "1080p Ultra",
  "1080p Medium",
  "1440p Ultra",
  "4K Ultra",
] as const;

const UNIT_MAP: Record<string, string> = {
  TDP: "FPS per Watts",
  Bandwidth: "FPS per GB/s",
  VRAM: "FPS per GB",
  Clock: "FPS per MHz",
  "Shaders Count": "FPS per Shaders Count",
};

const BASE_COLUMNS: readonly GridColDef<GpuRecord>[] = [
  {
    field: "Graphics Card",
    headerName: "Graphics Card",
    width: 192,
  },
  {
    field: "1080p Ultra",
    headerName: "1080p Ultra\n(FPS)",
    width: 160,
    sortComparator: compareStringNumbers,
  },
  {
    field: "1080p Medium",
    headerName: "1080p Medium\n(FPS)",
    width: 160,
    sortComparator: compareStringNumbers,
  },
  {
    field: "1440p Ultra",
    headerName: "1440p Ultra\n(FPS)",
    width: 160,
    sortComparator: compareStringNumbers,
  },
  {
    field: "4K Ultra",
    headerName: "4K Ultra\n(FPS)",
    width: 160,
    sortComparator: compareStringNumbers,
  },
  {
    field: "Chipset",
    headerName: "Chipset",
    width: 120,
  },
  {
    field: "Shaders Count",
    headerName: "Shaders Count",
    width: 150,
    sortComparator: compareStringNumbers,
  },
  {
    field: "Clock",
    headerName: "Clock",
    width: 120,
    sortComparator: compareStringNumbers,
  },
  {
    field: "VRAM",
    headerName: "VRAM",
    width: 192,
    sortComparator: compareStringNumbers,
  },
  {
    field: "Bandwidth",
    headerName: "Bandwidth",
    width: 130,
    sortComparator: compareStringNumbers,
  },
  {
    field: "TDP",
    headerName: "TDP",
    width: 100,
    sortComparator: compareStringNumbers,
  },
];

export default function GpuTableDatabase({
  gpuDatabase,
}: {
  gpuDatabase: readonly GpuRecord[];
}): React.JSX.Element {
  const [divisorField, setDivisorField] = React.useState("");
  const [baseGpu, setBaseGpu] = React.useState("");

  const divisorId = React.useId();
  const baseGpuId = React.useId();

  const columns = React.useMemo(() => {
    if (!divisorField) {
      return BASE_COLUMNS;
    }
    const unitLabel = UNIT_MAP[divisorField];
    return BASE_COLUMNS.map((col) => ({
      ...col,
      headerName: unitLabel
        ? col.headerName.replace("FPS", unitLabel)
        : col.headerName,
    }));
  }, [divisorField]);

  const rows = React.useMemo(() => {
    if (!divisorField && !baseGpu) {
      return gpuDatabase;
    }

    const computeRowMetrics = (row: GpuRecord): Record<string, number | null> => {
      const divisorValue = divisorField
        ? parseNumericValue(row[divisorField])
        : null;
      const metrics: Record<string, number | null> = {};

      for (const fpsField of FPS_FIELDS) {
        const rawFps = parseNumericValue(row[fpsField]);
        if (rawFps === null) {
          metrics[fpsField] = null;
        } else if (divisorField) {
          metrics[fpsField] =
            divisorValue && divisorValue !== 0 ? rawFps / divisorValue : null;
        } else {
          metrics[fpsField] = rawFps;
        }
      }
      return metrics;
    };

    const baseGpuRecord = baseGpu
      ? gpuDatabase.find((row) => row["Graphics Card"] === baseGpu)
      : undefined;
    const baseMetrics = baseGpuRecord ? computeRowMetrics(baseGpuRecord) : null;

    return gpuDatabase.map((row) => {
      const metrics = computeRowMetrics(row);
      const nextRow: GpuRecord = { ...row };

      for (const fpsField of FPS_FIELDS) {
        const value = metrics[fpsField];
        if (value === null) {
          nextRow[fpsField] = null;
          continue;
        }
        if (baseMetrics) {
          const baseValue = baseMetrics[fpsField];
          nextRow[fpsField] =
            baseValue && baseValue !== 0
              ? `${((value / baseValue) * 100).toFixed(3)}%`
              : null;
        } else {
          nextRow[fpsField] = value.toFixed(3);
        }
      }

      return nextRow;
    });
  }, [gpuDatabase, divisorField, baseGpu]);

  const controls = (
    <>
      <div className={dataGridStyles.controlGroup}>
        <label htmlFor={divisorId} className={dataGridStyles.controlLabel}>
          Divide FPS by:
        </label>
        <select
          id={divisorId}
          className={dataGridStyles.select}
          value={divisorField}
          onChange={(event) => setDivisorField(event.target.value)}
        >
          <option value="">None</option>
          <option value="Shaders Count">Shaders Count</option>
          <option value="Clock">Clock</option>
          <option value="VRAM">VRAM</option>
          <option value="Bandwidth">Bandwidth</option>
          <option value="TDP">TDP</option>
        </select>
      </div>

      <div className={dataGridStyles.controlGroup}>
        <label htmlFor={baseGpuId} className={dataGridStyles.controlLabel}>
          Base GPU (100%):
        </label>
        <select
          id={baseGpuId}
          className={dataGridStyles.select}
          value={baseGpu}
          onChange={(event) => setBaseGpu(event.target.value)}
        >
          <option value="">None</option>
          {gpuDatabase.map((gpuData) => {
            const name = String(gpuData["Graphics Card"] ?? "");
            return (
              <option key={name} value={name}>
                {name}
              </option>
            );
          })}
        </select>
      </div>
    </>
  );

  return (
    <DataGrid
      rows={rows}
      columns={columns}
      getRowId={(row) => String(row["Graphics Card"])}
      exportFileName="gpu-database.csv"
      controls={controls}
    />
  );
}

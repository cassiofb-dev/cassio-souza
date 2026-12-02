import React from "react";

import DataGrid, {
  dataGridStyles,
  type GridColDef,
} from "../../src/components/DataGrid";
import compareStringNumbers from "../../src/utils/compareStringNumbers";
import { parseNumericValue } from "../../src/utils/numericRegex";

import INMETRO_AIRCON_DATABASE from "./inmetro_aircon_database.json";

type AirconRecord = Record<string, string | number | null>;

const COMPARABLE_FIELDS = [
  "CAPACIDADE DE REFRIGERAÇÃO (BTU/H)",
  "IDRS",
  "CONSUMO DE ENERGIA (KWH/ANO)",
] as const;

const COLUMNS: readonly GridColDef<AirconRecord>[] = [
  {
    field: "FORNECEDOR",
    headerName: "Provider",
    width: 192,
  },
  {
    field: "MARCA",
    headerName: "Brand",
    width: 150,
  },
  {
    field: "TIPO",
    headerName: "Type",
    width: 160,
  },
  {
    field: "UNIDADE INTERNA (SPLIT)",
    headerName: "Internal Unity (Split)",
    width: 192,
  },
  {
    field: "UNIDADE EXTERNA (SPLIT)",
    headerName: "External Unity (Split)",
    width: 192,
  },
  {
    field: "MODELO (JANELA)",
    headerName: "Model (Window)",
    width: 160,
  },
  {
    field: "FUNÇÃO",
    headerName: "Function",
    width: 140,
  },
  {
    field: "TENSÃO",
    headerName: "Tension",
    width: 110,
  },
  {
    field: "ROTAÇÃO",
    headerName: "Rotation",
    width: 160,
  },
  {
    field: "FLUÍDO REFRIGERANTE",
    headerName: "Refrigerant Fluid",
    width: 150,
  },
  {
    field: "N° DE REGISTRO",
    headerName: "Registration Number",
    width: 160,
  },
  {
    field: "CAPACIDADE DE REFRIGERAÇÃO (BTU/H)",
    headerName: "Refrigeration Capacity (BTU/H)",
    width: 192,
    sortComparator: compareStringNumbers,
  },
  {
    field: "IDRS",
    headerName: "IDRS",
    width: 110,
    sortComparator: compareStringNumbers,
  },
  {
    field: "CONSUMO DE ENERGIA (KWH/ANO)",
    headerName: "Energy Consumption (KWH/Year)",
    width: 192,
    sortComparator: compareStringNumbers,
  },
  {
    field: "FAIXA DE CLASSIFICAÇÃO",
    headerName: "Classification",
    width: 130,
  },
];

const DATABASE_ROWS = INMETRO_AIRCON_DATABASE as AirconRecord[];

const BASE_AIRCON_OPTIONS = Array.from(
  new Set(
    DATABASE_ROWS.map((row) => row["UNIDADE INTERNA (SPLIT)"]).filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    ),
  ),
);

export default function AirconDataGrid(): React.JSX.Element {
  const [baseAircon, setBaseAircon] = React.useState("");
  const baseAirconId = React.useId();

  const rows = React.useMemo(() => {
    if (!baseAircon) {
      return DATABASE_ROWS;
    }

    let baseAirconRow: AirconRecord | undefined;
    for (let i = DATABASE_ROWS.length - 1; i >= 0; i--) {
      if (DATABASE_ROWS[i]["UNIDADE INTERNA (SPLIT)"] === baseAircon) {
        baseAirconRow = DATABASE_ROWS[i];
        break;
      }
    }

    if (!baseAirconRow) {
      return DATABASE_ROWS;
    }

    return DATABASE_ROWS.map((row) => {
      const nextRow: AirconRecord = { ...row };
      for (const field of COMPARABLE_FIELDS) {
        const value = parseNumericValue(row[field]);
        const baseValue = parseNumericValue(baseAirconRow[field]);
        nextRow[field] =
          value !== null && baseValue !== null && baseValue !== 0
            ? `${((value / baseValue) * 100).toFixed(3)}%`
            : null;
      }
      return nextRow;
    });
  }, [baseAircon]);

  const controls = (
    <div className={dataGridStyles.controlGroup}>
      <label htmlFor={baseAirconId} className={dataGridStyles.controlLabel}>
        Base Aircon Internal Unity (100%):
      </label>
      <select
        id={baseAirconId}
        className={dataGridStyles.select}
        value={baseAircon}
        onChange={(event) => setBaseAircon(event.target.value)}
      >
        <option value="">None</option>
        {BASE_AIRCON_OPTIONS.map((unit) => (
          <option key={unit} value={unit}>
            {unit}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <DataGrid
      rows={rows}
      columns={COLUMNS}
      exportFileName="inmetro-aircon-database.csv"
      controls={controls}
    />
  );
}

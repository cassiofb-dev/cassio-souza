import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { parseNumericValue } from '../src/utils/numericRegex';

type DataRow = Record<string, string | number | null>;

const readRows = (relativePath: string): DataRow[] =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8')) as DataRow[];

const GPU_FPS_FIELDS = ['1080p Ultra', '1080p Medium', '1440p Ultra', '4K Ultra'] as const;

const GPU_DATASETS = [
  {
    name: 'GPU rasterization',
    path: '../blog/2023-08-17-gpu-table-database/gpu_rasterization_database.json',
  },
  {
    name: 'GPU ray tracing',
    path: '../blog/2023-08-17-gpu-table-database/gpu_ray_tracing_database.json',
  },
] as const;

for (const { name, path } of GPU_DATASETS) {
  test(`${name} dataset has unique GPUs and numeric FPS values`, () => {
    const rows = readRows(path);
    assert.ok(rows.length > 0);

    const ids = new Set<string>();
    for (const [rowIndex, row] of rows.entries()) {
      const id = row['Graphics Card'];
      if (typeof id !== 'string' || id.trim() === '') {
        throw new Error(`Row ${rowIndex} has an invalid Graphics Card`);
      }
      ids.add(id);

      for (const field of GPU_FPS_FIELDS) {
        assert.ok(field in row, `${id} is missing ${field}`);
        if (row[field] !== null) {
          assert.notEqual(
            parseNumericValue(row[field]),
            null,
            `${id} has a non-numeric ${field}: ${String(row[field])}`,
          );
        }
      }
    }

    assert.equal(ids.size, rows.length);
  });
}

test('Inmetro air conditioner dataset keeps required columns and model identity', () => {
  const rows = readRows('../blog/2023-09-16-inmetro-aircon-database/inmetro_aircon_database.json');
  assert.ok(rows.length > 0);

  const requiredTextFields = ['FORNECEDOR', 'MARCA', 'TIPO'] as const;
  const numericFields = [
    'CAPACIDADE DE REFRIGERAÇÃO (BTU/H)',
    'IDRS',
    'CONSUMO DE ENERGIA (KWH/ANO)',
  ] as const;

  for (const [index, row] of rows.entries()) {
    for (const field of requiredTextFields) {
      assert.equal(typeof row[field], 'string', `Row ${index} is missing ${field}`);
      assert.notEqual((row[field] as string).trim(), '', `Row ${index} has an empty ${field}`);
    }

    for (const field of numericFields) {
      assert.ok(field in row, `Row ${index} is missing ${field}`);
      assert.notEqual(
        parseNumericValue(row[field]),
        null,
        `Row ${index} has a non-numeric ${field}: ${String(row[field])}`,
      );
    }

    const hasModelId = [row['UNIDADE INTERNA (SPLIT)'], row['MODELO (JANELA)']].some(
      (value) => typeof value === 'string' && value.trim().length > 0,
    );
    assert.ok(hasModelId, `Row ${index} has neither a split nor a window model`);
  }
});

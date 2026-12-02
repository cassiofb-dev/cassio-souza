import React from "react";
import styles from "./styles.module.css";

export type SortComparator = (a: unknown, b: unknown) => number;

export interface GridColDef<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  field: keyof T & string;
  headerName: string;
  width?: number;
  sortComparator?: SortComparator;
}

export interface DataGridProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  rows: readonly T[];
  columns: readonly GridColDef<T>[];
  getRowId?: (row: T, index: number) => string | number;
  initialPageSize?: number;
  pageSizeOptions?: readonly number[];
  exportFileName?: string;
  controls?: React.ReactNode;
}

type SortDirection = "asc" | "desc";

interface SortState {
  field: string;
  direction: SortDirection;
}

function isEmptyCell(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}

function defaultCompare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function escapeCsvField(value: unknown): string {
  if (isEmptyCell(value)) {
    return "";
  }
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export { styles as dataGridStyles };

export default function DataGrid<
  T extends Record<string, unknown> = Record<string, unknown>,
>({
  rows,
  columns,
  getRowId,
  initialPageSize = 100,
  pageSizeOptions = [25, 50, 100],
  exportFileName = "table-data.csv",
  controls,
}: DataGridProps<T>): React.JSX.Element {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortState, setSortState] = React.useState<SortState | null>(null);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(initialPageSize);
  const [compact, setCompact] = React.useState(false);
  const [columnMenuOpen, setColumnMenuOpen] = React.useState(false);
  const [hiddenFields, setHiddenFields] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const pageSizeId = React.useId();
  const columnMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!columnMenuOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (
        columnMenuRef.current &&
        !columnMenuRef.current.contains(event.target as Node)
      ) {
        setColumnMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setColumnMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [columnMenuOpen]);

  const visibleColumns = React.useMemo(
    () => columns.filter((column) => !hiddenFields.has(column.field)),
    [columns, hiddenFields],
  );

  const indexedRows = React.useMemo(
    () =>
      rows.map((row, index) => ({
        row,
        id: getRowId ? getRowId(row, index) : index,
      })),
    [rows, getRowId],
  );

  const filteredRows = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return indexedRows;
    }
    return indexedRows.filter(({ row }) =>
      visibleColumns.some((column) => {
        const value = row[column.field];
        return !isEmptyCell(value) && String(value).toLowerCase().includes(query);
      }),
    );
  }, [indexedRows, visibleColumns, searchQuery]);

  const sortedRows = React.useMemo(() => {
    if (!sortState) {
      return filteredRows;
    }
    const column = columns.find((col) => col.field === sortState.field);
    if (!column) {
      return filteredRows;
    }
    const comparator = column.sortComparator ?? defaultCompare;
    const multiplier = sortState.direction === "asc" ? 1 : -1;

    return [...filteredRows].sort((entryA, entryB) => {
      const valueA = entryA.row[column.field];
      const valueB = entryB.row[column.field];
      const emptyA = isEmptyCell(valueA);
      const emptyB = isEmptyCell(valueB);

      // Keep missing cells at the end regardless of sort direction.
      if (emptyA && emptyB) return 0;
      if (emptyA) return 1;
      if (emptyB) return -1;

      return comparator(valueA, valueB) * multiplier;
    });
  }, [filteredRows, columns, sortState]);

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(page, pageCount - 1);

  const paginatedRows = React.useMemo(() => {
    const start = safePage * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, safePage, pageSize]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
    setPage(0);
  };

  const handleSort = (field: string) => {
    setSortState((prev) => {
      if (!prev || prev.field !== field) {
        return { field, direction: "asc" };
      }
      if (prev.direction === "asc") {
        return { field, direction: "desc" };
      }
      return null;
    });
    setPage(0);
  };

  const toggleColumn = (field: string) => {
    setHiddenFields((prev) => {
      const next = new Set(prev);
      if (next.has(field)) {
        next.delete(field);
      } else if (columns.length - next.size > 1) {
        next.add(field);
      }
      return next;
    });
  };

  const handleExportCsv = () => {
    const headerRow = visibleColumns
      .map((col) => escapeCsvField(col.headerName.replace(/\n/g, " ")))
      .join(",");
    const dataRows = sortedRows.map(({ row }) =>
      visibleColumns.map((col) => escapeCsvField(row[col.field])).join(","),
    );
    const csvContent = [headerRow, ...dataRows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const startRow = totalRows === 0 ? 0 : safePage * pageSize + 1;
  const endRow = Math.min(totalRows, (safePage + 1) * pageSize);

  return (
    <div className={styles.container}>
      {controls ? <div className={styles.controls}>{controls}</div> : null}

      <div className={`${styles.gridFrame} ${compact ? styles.compact : ""}`}>
        <div className={styles.toolbar}>
          <div className={styles.searchWrapper}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search..."
              aria-label="Search table rows"
              value={searchQuery}
              onChange={handleSearchChange}
            />
            {searchQuery ? (
              <button
                type="button"
                className={styles.clearButton}
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery("");
                  setPage(0);
                }}
              >
                ×
              </button>
            ) : null}
          </div>

          <div className={styles.toolbarActions}>
            <div className={styles.columnMenuWrapper} ref={columnMenuRef}>
              <button
                type="button"
                className={styles.toolbarButton}
                aria-expanded={columnMenuOpen}
                onClick={() => setColumnMenuOpen((open) => !open)}
              >
                Columns ({visibleColumns.length}/{columns.length})
              </button>
              {columnMenuOpen ? (
                <div className={styles.columnMenu} role="menu">
                  <div className={styles.columnMenuHeader}>
                    <span>Visible columns</span>
                    <button
                      type="button"
                      className={styles.columnMenuReset}
                      onClick={() => setHiddenFields(new Set())}
                    >
                      Show all
                    </button>
                  </div>
                  {columns.map((col) => {
                    const checked = !hiddenFields.has(col.field);
                    return (
                      <label key={col.field} className={styles.columnOption}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleColumn(col.field)}
                        />
                        <span>{col.headerName.replace(/\n/g, " ")}</span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              className={styles.toolbarButton}
              onClick={() => setCompact((prev) => !prev)}
            >
              {compact ? "Standard" : "Compact"}
            </button>

            <button
              type="button"
              className={styles.toolbarButton}
              onClick={handleExportCsv}
              disabled={totalRows === 0}
            >
              Export CSV
            </button>
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                {visibleColumns.map((column) => {
                  const isSorted = sortState?.field === column.field;
                  const ariaSort = isSorted
                    ? sortState.direction === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";
                  const indicator = !isSorted
                    ? "⇅"
                    : sortState.direction === "asc"
                      ? "▲"
                      : "▼";

                  return (
                    <th
                      key={column.field}
                      scope="col"
                      aria-sort={ariaSort}
                      style={{
                        minWidth: column.width ? `${column.width}px` : undefined,
                      }}
                    >
                      <button
                        type="button"
                        className={styles.sortButton}
                        onClick={() => handleSort(column.field)}
                      >
                        <span>{column.headerName}</span>
                        <span
                          aria-hidden="true"
                          className={`${styles.sortIndicator} ${
                            isSorted ? styles.sortIndicatorActive : ""
                          }`}
                        >
                          {indicator}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length}
                    className={styles.emptyState}
                  >
                    No matching rows found.
                  </td>
                </tr>
              ) : (
                paginatedRows.map(({ row, id }) => (
                  <tr key={id}>
                    {visibleColumns.map((column) => {
                      const value = row[column.field];
                      const empty = isEmptyCell(value);
                      return (
                        <td
                          key={column.field}
                          className={empty ? styles.emptyCell : undefined}
                        >
                          {empty ? "—" : String(value)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.footer}>
          <div className={styles.pageSizeGroup}>
            <label htmlFor={pageSizeId}>Rows per page:</label>
            <select
              id={pageSizeId}
              className={styles.select}
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(0);
              }}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.paginationGroup}>
            <span>
              {startRow}–{endRow} of {totalRows}
            </span>
            <button
              type="button"
              className={styles.toolbarButton}
              aria-label="Previous page"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Prev
            </button>
            <button
              type="button"
              className={styles.toolbarButton}
              aria-label="Next page"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

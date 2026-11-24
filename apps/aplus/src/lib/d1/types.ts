// D1 qatlami turlari. Kind — ustun D1 da qanday saqlanishi (scripts/d1/ddl.ts → kindOf).
export type Kind = "text" | "int" | "real" | "bool" | "json" | "ts" | "date" | "blob";
export type RtTable = { c: Record<string, Kind>; pk: string[]; fk: [name: string, cols: string[], table: string, fcols: string[]][] };
export type RtSchema = Record<string, RtTable>;

export type Row = Record<string, unknown>;
export type Stmt = { sql: string; params?: unknown[] };

/**
 * SQL bajaruvchi: prod da D1 binding, testlarda node:sqlite (tests/helpers/sqlite.ts).
 * batch — bitta tranzaksiya (D1 batch ham shunday): biror bayonot xato bersa hammasi bekor.
 */
export interface Sql {
  all(sql: string, params?: unknown[]): Promise<Row[]>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number; rows: Row[] }>;
  batch(stmts: Stmt[]): Promise<Row[][]>;
}

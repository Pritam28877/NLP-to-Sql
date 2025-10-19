// Tool execution result structure
export interface ToolResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  durationMs?: number;
  metadata?: Record<string, any>;
}

// Base tool interface
export interface BaseTool {
  name: string;
  description: string;
  execute(input: any): Promise<ToolResult>;
  validate?(input: any): boolean;
}

// Schema introspection types
export interface ColumnInfo {
  name: string;
  type: string;
  pk?: boolean;
  unique?: boolean;
  fk?: { table: string; column: string };
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
}

export interface Relationship {
  from: string;
  to: string;
}

export interface SchemaIntrospectionResult {
  tables: TableInfo[];
  relationships: Relationship[];
  rowCounts?: Record<string, number>;
}

// NL to SQL types
export interface SQLCandidate {
  sql: string;
  parameters: Record<string, any>;
  justification: string;
  riskNotes?: string[];
}

export interface NLToSQLResult {
  candidates: SQLCandidate[];
}

// Query execution types
export interface QueryResult {
  columns: string[];
  rows: any[][];
}

// Result explainer types
export interface ExplainerResult {
  summary: string;
  followUps?: string[];
}


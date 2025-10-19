import { getDatabase } from '../database/connection';
import { BaseTool, ToolResult, SchemaIntrospectionResult, TableInfo, ColumnInfo, Relationship } from '../types/tools';

interface SchemaIntrospectInput {
  includeRowCounts?: boolean;
}

export class DbSchemaIntrospectTool implements BaseTool {
  name = 'db_schema_introspect_tool';
  description = 'Introspects database schema to understand tables, columns, relationships, and optionally row counts';

  async execute(input: SchemaIntrospectInput): Promise<ToolResult<SchemaIntrospectionResult>> {
    const startTime = Date.now();
    
    try {
      const db = getDatabase();
      const tables: TableInfo[] = [];
      const relationships: Relationship[] = [];
      const rowCounts: Record<string, number> = {};

      // Get all tables
      const tablesQuery = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' 
        AND name NOT LIKE 'sqlite_%'
        ORDER BY name
      `);
      
      const tableNames = tablesQuery.all() as { name: string }[];

      // For each table, get column information
      for (const { name: tableName } of tableNames) {
        const columns: ColumnInfo[] = [];
        
        // Get table info including column definitions
        const tableInfo = db.pragma(`table_info(${tableName})`) as Array<{
          cid: number;
          name: string;
          type: string;
          notnull: number;
          dflt_value: any;
          pk: number;
        }>;

        // Get foreign key info
        const foreignKeys = db.pragma(`foreign_key_list(${tableName})`) as Array<{
          id: number;
          seq: number;
          table: string;
          from: string;
          to: string;
          on_update: string;
          on_delete: string;
          match: string;
        }>;

        // Build foreign key map
        const fkMap = new Map<string, { table: string; column: string }>();
        for (const fk of foreignKeys) {
          fkMap.set(fk.from, { table: fk.table, column: fk.to });
          relationships.push({
            from: `${tableName}.${fk.from}`,
            to: `${fk.table}.${fk.to}`
          });
        }

        // Get unique constraints
        const indexes = db.pragma(`index_list(${tableName})`) as Array<{
          seq: number;
          name: string;
          unique: number;
          origin: string;
          partial: number;
        }>;

        const uniqueColumns = new Set<string>();
        for (const index of indexes) {
          if (index.unique) {
            const indexInfo = db.pragma(`index_info(${index.name})`) as Array<{
              seqno: number;
              cid: number;
              name: string;
            }>;
            if (indexInfo.length === 1) {
              uniqueColumns.add(indexInfo[0].name);
            }
          }
        }

        // Build column info
        for (const col of tableInfo) {
          const columnInfo: ColumnInfo = {
            name: col.name,
            type: col.type
          };

          if (col.pk) {
            columnInfo.pk = true;
          }

          if (uniqueColumns.has(col.name)) {
            columnInfo.unique = true;
          }

          const fk = fkMap.get(col.name);
          if (fk) {
            columnInfo.fk = fk;
          }

          columns.push(columnInfo);
        }

        tables.push({ name: tableName, columns });

        // Get row count if requested
        if (input.includeRowCounts) {
          const countResult = db.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get() as { count: number };
          rowCounts[tableName] = countResult.count;
        }
      }

      const result: SchemaIntrospectionResult = {
        tables,
        relationships,
        ...(input.includeRowCounts && { rowCounts })
      };

      return {
        success: true,
        data: result,
        durationMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        durationMs: Date.now() - startTime
      };
    }
  }

  validate(input: SchemaIntrospectInput): boolean {
    return typeof input === 'object';
  }
}







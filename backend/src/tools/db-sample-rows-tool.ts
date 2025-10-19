import { getDatabase } from '../database/connection';
import { BaseTool, ToolResult } from '../types/tools';

interface SampleRowsInput {
  table: string;
  limit?: number;
}

interface SampleRowsResult {
  rows: Record<string, any>[];
}

export class DbSampleRowsTool implements BaseTool {
  name = 'db_sample_rows_tool';
  description = 'Retrieves a small sample of rows from a specified table for validation purposes';

  async execute(input: SampleRowsInput): Promise<ToolResult<SampleRowsResult>> {
    const startTime = Date.now();
    
    try {
      if (!this.validate(input)) {
        return {
          success: false,
          error: 'Invalid input: table name is required',
          durationMs: Date.now() - startTime
        };
      }

      const db = getDatabase();
      const limit = input.limit || 5;

      // Validate table exists
      const tableExists = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name = ?
      `).get(input.table);

      if (!tableExists) {
        return {
          success: false,
          error: `Table '${input.table}' does not exist`,
          durationMs: Date.now() - startTime
        };
      }

      // Get sample rows
      const rows = db.prepare(`SELECT * FROM ${input.table} LIMIT ?`).all(limit) as Record<string, any>[];

      return {
        success: true,
        data: { rows },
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

  validate(input: SampleRowsInput): boolean {
    return typeof input === 'object' && typeof input.table === 'string' && input.table.length > 0;
  }
}






import { getDatabase } from '../database/connection';
import { BaseTool, ToolResult, QueryResult } from '../types/tools';

interface SQLQueryInput {
  sql: string;
  parameters?: Record<string, any>;
}

export class DbSQLQueryTool implements BaseTool {
  name = 'db_sql_query_tool';
  description = 'Executes a read-only SQL statement with safety checks and optional parameters';

  // Forbidden SQL keywords that could modify data
  private readonly FORBIDDEN_KEYWORDS = [
    'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE', 'ALTER',
    'TRUNCATE', 'REPLACE', 'PRAGMA', 'ATTACH', 'DETACH',
    'VACUUM', 'REINDEX'
  ];

  async execute(input: SQLQueryInput): Promise<ToolResult<QueryResult>> {
    const startTime = Date.now();
    
    try {
      if (!this.validate(input)) {
        return {
          success: false,
          error: 'Invalid input: sql is required',
          durationMs: Date.now() - startTime
        };
      }

      // Security check: ensure query is read-only
      const securityCheck = this.checkSQLSafety(input.sql);
      if (!securityCheck.safe) {
        return {
          success: false,
          error: `SQL query rejected: ${securityCheck.reason}`,
          durationMs: Date.now() - startTime
        };
      }

      const db = getDatabase();
      
      // Prepare and execute the query
      const stmt = db.prepare(input.sql);
      
      // Convert parameters to positional or named format
      let rows: any[];
      if (input.parameters && Object.keys(input.parameters).length > 0) {
        rows = stmt.all(input.parameters);
      } else {
        rows = stmt.all();
      }

      // Get column names
      const columns = stmt.columns().map(col => col.name);

      // Convert rows to array format
      const rowsArray = rows.map(row => 
        columns.map(col => row[col])
      );

      return {
        success: true,
        data: {
          columns,
          rows: rowsArray
        },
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

  validate(input: SQLQueryInput): boolean {
    return typeof input === 'object' && typeof input.sql === 'string' && input.sql.trim().length > 0;
  }

  private checkSQLSafety(sql: string): { safe: boolean; reason?: string } {
    const normalizedSQL = sql.trim().toUpperCase();

    // Check if it's a SELECT statement
    if (!normalizedSQL.startsWith('SELECT')) {
      return { safe: false, reason: 'Only SELECT statements are allowed' };
    }

    // Check for forbidden keywords
    for (const keyword of this.FORBIDDEN_KEYWORDS) {
      // Use word boundaries to avoid false positives
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(sql)) {
        return { safe: false, reason: `Forbidden keyword detected: ${keyword}` };
      }
    }

    // Check for semicolons that might indicate multiple statements
    const statements = sql.split(';').filter(s => s.trim().length > 0);
    if (statements.length > 1) {
      return { safe: false, reason: 'Multiple statements not allowed' };
    }

    return { safe: true };
  }
}






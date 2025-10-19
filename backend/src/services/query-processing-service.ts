import { getToolRegistry } from '../tools/tool-registry';
import { SchemaIntrospectionResult, QueryResult } from '../types/tools';

export interface QueryProcessingResult {
  success: boolean;
  answer?: string;
  data?: QueryResult;
  explanation?: {
    summary: string;
    followUps?: string[];
  };
  executionSteps?: Array<{
    tool: string;
    duration: number;
    success: boolean;
  }>;
  error?: string;
  totalDuration: number;
}

export class QueryProcessingService {
  private toolRegistry = getToolRegistry();

  async processNaturalLanguageQuery(question: string): Promise<QueryProcessingResult> {
    const startTime = Date.now();
    const executionSteps: Array<{ tool: string; duration: number; success: boolean }> = [];

    try {
      // Step 1: Introspect schema
      const schemaResult = await this.toolRegistry.executeTool('db_schema_introspect_tool', {
        includeRowCounts: true
      });

      executionSteps.push({
        tool: 'db_schema_introspect_tool',
        duration: schemaResult.durationMs || 0,
        success: schemaResult.success
      });

      if (!schemaResult.success) {
        return {
          success: false,
          error: `Schema introspection failed: ${schemaResult.error}`,
          executionSteps,
          totalDuration: Date.now() - startTime
        };
      }

      const schema: SchemaIntrospectionResult = schemaResult.data;

      // Step 2: Convert natural language to SQL
      const nlToSqlResult = await this.toolRegistry.executeTool('nl_to_sql_tool', {
        question,
        schema
      });

      executionSteps.push({
        tool: 'nl_to_sql_tool',
        duration: nlToSqlResult.durationMs || 0,
        success: nlToSqlResult.success
      });

      if (!nlToSqlResult.success) {
        return {
          success: false,
          error: `SQL generation failed: ${nlToSqlResult.error}`,
          executionSteps,
          totalDuration: Date.now() - startTime
        };
      }

      // Get the first candidate SQL
      const candidates = nlToSqlResult.data.candidates;
      if (!candidates || candidates.length === 0) {
        return {
          success: false,
          error: 'No SQL candidates generated',
          executionSteps,
          totalDuration: Date.now() - startTime
        };
      }

      const primaryCandidate = candidates[0];

      // Step 3: Execute SQL query
      const queryResult = await this.toolRegistry.executeTool('db_sql_query_tool', {
        sql: primaryCandidate.sql,
        parameters: primaryCandidate.parameters
      });

      executionSteps.push({
        tool: 'db_sql_query_tool',
        duration: queryResult.durationMs || 0,
        success: queryResult.success
      });

      if (!queryResult.success) {
        return {
          success: false,
          error: `Query execution failed: ${queryResult.error}`,
          executionSteps,
          totalDuration: Date.now() - startTime
        };
      }

      const data: QueryResult = queryResult.data;

      // Step 4: Explain results
      const explainerResult = await this.toolRegistry.executeTool('result_explainer_tool', {
        columns: data.columns,
        rows: data.rows,
        question
      });

      executionSteps.push({
        tool: 'result_explainer_tool',
        duration: explainerResult.durationMs || 0,
        success: explainerResult.success
      });

      let explanation;
      if (explainerResult.success) {
        explanation = explainerResult.data;
      }

      return {
        success: true,
        answer: explanation?.summary || 'Query executed successfully',
        data,
        explanation,
        executionSteps,
        totalDuration: Date.now() - startTime
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        executionSteps,
        totalDuration: Date.now() - startTime
      };
    }
  }

  async getSchema(): Promise<SchemaIntrospectionResult> {
    const result = await this.toolRegistry.executeTool('db_schema_introspect_tool', {
      includeRowCounts: true
    });

    if (!result.success) {
      throw new Error(`Schema introspection failed: ${result.error}`);
    }

    return result.data;
  }

  async getSampleRows(table: string, limit: number = 5): Promise<Record<string, any>[]> {
    const result = await this.toolRegistry.executeTool('db_sample_rows_tool', {
      table,
      limit
    });

    if (!result.success) {
      throw new Error(`Sample rows fetch failed: ${result.error}`);
    }

    return result.data.rows;
  }
}







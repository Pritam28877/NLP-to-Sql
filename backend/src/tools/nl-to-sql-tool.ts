import OpenAI from 'openai';
import { BaseTool, ToolResult, NLToSQLResult, SchemaIntrospectionResult } from '../types/tools';

interface NLToSQLInput {
  question: string;
  schema: SchemaIntrospectionResult;
}

export class NLToSQLTool implements BaseTool {
  name = 'nl_to_sql_tool';
  description = 'Converts natural language questions to parameterized, read-only SQL queries';
  private openai: OpenAI | null = null;
  private apiKeyAvailable: boolean;

  constructor() {
    this.apiKeyAvailable = !!process.env.OPENAI_API_KEY;
    if (this.apiKeyAvailable) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    } else {
      console.warn('⚠️  OPENAI_API_KEY not set - nl_to_sql_tool will return errors when called');
    }
  }

  async execute(input: NLToSQLInput): Promise<ToolResult<NLToSQLResult>> {
    const startTime = Date.now();
    
    try {
      if (!this.apiKeyAvailable || !this.openai) {
        return {
          success: false,
          error: 'OPENAI_API_KEY environment variable is required. Please set it in your .env file.',
          durationMs: Date.now() - startTime
        };
      }

      if (!this.validate(input)) {
        return {
          success: false,
          error: 'Invalid input: question and schema are required',
          durationMs: Date.now() - startTime
        };
      }

      // Build schema context for the LLM
      const schemaContext = this.buildSchemaContext(input.schema);

      const systemPrompt = `You are a SQL expert. Convert natural language questions to safe, parameterized, READ-ONLY SQL queries.

STRICT RULES:
1. ONLY generate SELECT statements
2. NO DDL (CREATE, ALTER, DROP) or DML (INSERT, UPDATE, DELETE) statements
3. Use explicit JOINs, never implicit joins
4. Avoid SELECT *
5. Use stable ordering for top-N queries
6. Use parameterized queries when filtering by specific values
7. Consider which order statuses should be included for revenue/sales questions

Schema Context:
${schemaContext}

Generate 1-3 candidate SQL queries with:
- The SQL query itself
- Parameters object (if any)
- Justification explaining the query logic
- Risk notes about potential issues or considerations

Return ONLY valid JSON in this exact format:
{
  "candidates": [
    {
      "sql": "SELECT ... FROM ... WHERE ...",
      "parameters": {},
      "justification": "explanation of query logic",
      "riskNotes": ["optional notes about edge cases"]
    }
  ]
}`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: input.question }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1
      });

      const responseContent = completion.choices[0]?.message?.content;
      if (!responseContent) {
        return {
          success: false,
          error: 'No response from OpenAI',
          durationMs: Date.now() - startTime
        };
      }

      const result = JSON.parse(responseContent) as NLToSQLResult;

      // Validate that all queries are SELECT only
      for (const candidate of result.candidates) {
        const sql = candidate.sql.trim().toUpperCase();
        if (!sql.startsWith('SELECT')) {
          return {
            success: false,
            error: 'Generated query is not a SELECT statement',
            durationMs: Date.now() - startTime
          };
        }
      }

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

  validate(input: NLToSQLInput): boolean {
    return (
      typeof input === 'object' &&
      typeof input.question === 'string' &&
      input.question.length > 0 &&
      typeof input.schema === 'object' &&
      Array.isArray(input.schema.tables)
    );
  }

  private buildSchemaContext(schema: SchemaIntrospectionResult): string {
    let context = 'Tables:\n';
    
    for (const table of schema.tables) {
      context += `\n${table.name}:\n`;
      for (const col of table.columns) {
        let colDesc = `  - ${col.name} (${col.type})`;
        if (col.pk) colDesc += ' [PRIMARY KEY]';
        if (col.unique) colDesc += ' [UNIQUE]';
        if (col.fk) colDesc += ` [FK -> ${col.fk.table}.${col.fk.column}]`;
        context += colDesc + '\n';
      }
    }

    if (schema.relationships.length > 0) {
      context += '\nRelationships:\n';
      for (const rel of schema.relationships) {
        context += `  - ${rel.from} -> ${rel.to}\n`;
      }
    }

    if (schema.rowCounts) {
      context += '\nRow Counts:\n';
      for (const [table, count] of Object.entries(schema.rowCounts)) {
        context += `  - ${table}: ${count} rows\n`;
      }
    }

    return context;
  }
}


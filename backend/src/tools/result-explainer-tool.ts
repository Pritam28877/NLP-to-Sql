import OpenAI from 'openai';
import { BaseTool, ToolResult, ExplainerResult } from '../types/tools';

interface ExplainerInput {
  columns: string[];
  rows: any[][];
  question?: string;
}

export class ResultExplainerTool implements BaseTool {
  name = 'result_explainer_tool';
  description = 'Summarizes query results into concise, accurate explanations with unit handling';
  private openai: OpenAI | null = null;
  private apiKeyAvailable: boolean;

  constructor() {
    this.apiKeyAvailable = !!process.env.OPENAI_API_KEY;
    if (this.apiKeyAvailable) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    } else {
      console.warn('⚠️  OPENAI_API_KEY not set - result_explainer_tool will return errors when called');
    }
  }

  async execute(input: ExplainerInput): Promise<ToolResult<ExplainerResult>> {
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
          error: 'Invalid input: columns and rows are required',
          durationMs: Date.now() - startTime
        };
      }

      // Convert tabular data to readable format
      const dataContext = this.formatDataForExplanation(input.columns, input.rows);

      const systemPrompt = `You are a data analyst assistant. Summarize query results concisely and accurately.

RULES:
1. Be direct and factual
2. Handle units properly (e.g., cents -> dollars, timestamps -> readable dates)
3. Highlight key insights
4. Keep summaries under 3 sentences
5. Suggest relevant follow-up questions if appropriate

Format response as JSON:
{
  "summary": "Brief summary of the results",
  "followUps": ["Optional", "follow-up", "questions"]
}`;

      const userPrompt = input.question 
        ? `Original Question: ${input.question}\n\nQuery Results:\n${dataContext}\n\nProvide a summary.`
        : `Query Results:\n${dataContext}\n\nProvide a summary.`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3
      });

      const responseContent = completion.choices[0]?.message?.content;
      if (!responseContent) {
        return {
          success: false,
          error: 'No response from OpenAI',
          durationMs: Date.now() - startTime
        };
      }

      const result = JSON.parse(responseContent) as ExplainerResult;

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

  validate(input: ExplainerInput): boolean {
    return (
      typeof input === 'object' &&
      Array.isArray(input.columns) &&
      Array.isArray(input.rows)
    );
  }

  private formatDataForExplanation(columns: string[], rows: any[][]): string {
    if (rows.length === 0) {
      return 'No results found.';
    }

    let formatted = `Columns: ${columns.join(', ')}\n\n`;
    formatted += `Result count: ${rows.length} row(s)\n\n`;
    
    // Format first 10 rows as table
    const displayRows = rows.slice(0, 10);
    formatted += 'Data:\n';
    
    for (const row of displayRows) {
      const rowObj: Record<string, any> = {};
      columns.forEach((col, idx) => {
        rowObj[col] = row[idx];
      });
      formatted += JSON.stringify(rowObj, null, 2) + '\n';
    }

    if (rows.length > 10) {
      formatted += `\n... and ${rows.length - 10} more row(s)`;
    }

    return formatted;
  }
}


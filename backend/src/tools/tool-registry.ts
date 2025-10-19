import { BaseTool } from '../types/tools';
import { DbSchemaIntrospectTool } from './db-schema-introspect-tool';
import { DbSampleRowsTool } from './db-sample-rows-tool';
import { NLToSQLTool } from './nl-to-sql-tool';
import { DbSQLQueryTool } from './db-sql-query-tool';
import { ResultExplainerTool } from './result-explainer-tool';

export class ToolRegistry {
  private tools: Map<string, BaseTool>;

  constructor() {
    this.tools = new Map();
    this.registerDefaultTools();
  }

  private registerDefaultTools(): void {
    this.registerTool(new DbSchemaIntrospectTool());
    this.registerTool(new DbSampleRowsTool());
    this.registerTool(new NLToSQLTool());
    this.registerTool(new DbSQLQueryTool());
    this.registerTool(new ResultExplainerTool());
  }

  registerTool(tool: BaseTool): void {
    this.tools.set(tool.name, tool);
  }

  getTool(name: string): BaseTool | undefined {
    return this.tools.get(name);
  }

  getAllTools(): BaseTool[] {
    return Array.from(this.tools.values());
  }

  getToolNames(): string[] {
    return Array.from(this.tools.keys());
  }

  async executeTool(name: string, input: any): Promise<any> {
    const tool = this.getTool(name);
    if (!tool) {
      throw new Error(`Tool '${name}' not found`);
    }

    // Validate input if tool has validation
    if (tool.validate && !tool.validate(input)) {
      throw new Error(`Invalid input for tool '${name}'`);
    }

    return await tool.execute(input);
  }
}

// Singleton instance
let registryInstance: ToolRegistry | null = null;

export function getToolRegistry(): ToolRegistry {
  if (!registryInstance) {
    registryInstance = new ToolRegistry();
  }
  return registryInstance;
}


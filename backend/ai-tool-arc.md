### AI Response + Tool Orchestration (Process Only)

- **Entrypoints**
  - `src/routes/chat.ts` calls `AgentService.processMessage` (non-stream) or `processMessageWithStreaming` (SSE).

- **High-level sequence**
  1. Ensure conversation exists; wait if summarization is in progress.
  2. Load minimal recent context via `loadConversationContext`.
  3. Save the user message for ID linkage.
  4. Run intent analysis: `IntentAnalysisService.analyzeIntent` → returns:
     - `currentIntent`, `contextualRelevance`, `relationshipToHistory`, `keyTopics`.
     - Tool planning: `toolExecutionPlan[]`, `queryType`, `executionStrategy`.
     - Legacy context fields for fallback.
  5. Retrieve smart context based on the plan: `SmartContextService.retrieveContext`.
     - Executes tools per strategy (single/parallel/sequential/conditional).
     - Synthesizes results and returns `SmartContextResult` with confidence metrics.
  6. Build messages for the LLM using structured system prompt:
     - `ToolContextService.buildStructuredSystemPrompt` → `renderStructuredPrompt`.
     - Include only recent messages to force tool-based recall; enrich with summaries/metadata and optional roleplay/behavioral memory.
  7. Provide tool definitions to the LLM (function calling) via `ToolRegistry.getToolDefinitions` if enabled.
  8. Call OpenAI chat completion.
  9. If the assistant returns `tool_calls`, execute them:
     - `executeToolCalls` → `ToolRegistry.executeTool`.
     - Collect `ToolUsageContext[]` with timing/success/error and usage tracking.
  10. Convert raw tool outputs into actionable tool messages:
      - Single-tool: `processToolResultsWithContext` + `ToolContextService.createContextualizedResult`.
      - Multi-tool: `processMultiToolResults` for synthesis + per-call messages.
  11. Make a follow-up completion including tool messages to produce final assistant content.
  12. Persist assistant message, tool usages, and update aggregated token/cost metrics. Trigger background summarization and memory tasks.

- **Intent analysis (planning)** — `src/services/intent-analysis-service.ts`
  - Uses OpenAI with a strict JSON schema to produce a structured plan:
    - `toolExecutionPlan[]`: tool names, priority, required, reasoning, parameters, timeouts, retries, fallbacks.
    - `queryType`: simple | hybrid_temporal_current | hybrid_topic_current | comprehensive | temporal_only | current_only.
    - `executionStrategy`: single | parallel | sequential | conditional.
  - Also computes confidence (`confidenceLevel`, `confidenceScore`, `confidenceFactors`).
  - After `SmartContextService` runs, `updateConfidenceWithSearchResults` adjusts confidence based on actual retrieval quality.

- **Smart context retrieval + multi-tool execution** — `src/services/smart-context-service.ts`
  - Inputs: `conversationId`, `IntentAnalysisResult`.
  - If `toolExecutionPlan` exists:
    - Executes tools per `executionStrategy`:
      - single → one plan entry.
      - parallel → run all plans concurrently.
      - sequential → stop on critical failure.
      - conditional → skip lower-priority tools if critical succeeded with sufficient results.
    - Each tool plan funnels to one of:
      - `getSemanticContext` (semantic search).
      - `getDateBasedContext` (time-based recall).
      - `webSearchTool.execute` (current info), adapted into `SmartContextResult` shape.
    - Synthesizes all successful results (`synthesizeMultiToolResults`) with deduplication and priority-aware merge; attaches multi-tool metadata and confidence.
  - Else (legacy fallback): choose retrieval by `contextRetrievalStrategy` among `recent_only`, `semantic_search`, `date_based_search`, `all_available`.

- **LLM messaging + tool function calling** — `src/services/agent-service.ts`
  - `prepareMessagesForOpenAI`:
    - Builds an enhanced system prompt with: base identity, optional roleplay instructions, behavioral memory, conversation summaries, confidence/context guidance.
    - Sends the system prompt + only the last few messages.
  - `toolRegistry.getToolDefinitions()` provides OpenAI function tool specs when tools are enabled.
  - First OpenAI call may return `tool_calls`.
  - `executeToolCalls` pipeline:
    - Parse args JSON, run `ToolRegistry.executeTool(toolName, input)`.
    - Capture `success/error`, duration, and track usage (`UsageTrackingService`).
  - Tool result integration:
    - For single-tool: contextualize and create clear, actionable tool messages.
    - For multi-tool: categorize by priority, synthesize overview, and still provide per-call tool messages (API requirement).
  - Follow-up OpenAI call uses the tool messages to generate the final assistant text.

- **Tool registry + execution** — `src/tools/tool-registry.ts`, `src/tools/base-tool.ts`
  - Registry:
    - Initializes and registers default tools: `web_search`, `semantic_topic_search`, `date_based_topic_search`, `topic_count_tool`, `current_time_tool`.
    - `executeTool(name, input, options)` → resolve tool, check enabled, call `tool.execute` with resilience.
  - Base tool (`BaseTool`):
    - Input validation hook: `validate` (tool-specific).
    - Resilience: circuit breaker, retries, delays; returns `ToolResult { success, data|error, duration, retries, circuitBreakerState }`.

- **Persistence + background processing** — `src/services/agent-service.ts`
  - `persistConversation`:
    - Save assistant message with token/cost, bulk-save `toolUsages` rows.
    - Update conversation aggregates (total tokens/cost).
    - Trigger summarization queue; on completion, summaries are stored for future retrieval.
  - Background tasks (non-blocking):
    - Behavioral memory update.
    - Roleplay enhancement (detects role instructions; may use `web_search` for character research).

- **Streaming variant** — `processMessageWithStreaming`
  - Mirrors the non-stream path but emits SSE events at key steps (init, wait-for-summarization, context load, intent analysis start, tool completion events, final message_complete or error).

- **Data shapes (names only)**
  - Planning: `IntentAnalysisResult` → `toolExecutionPlan[]`, `queryType`, `executionStrategy`, confidence fields.
  - Retrieval: `SmartContextResult` → `summaries[]`, `retrievalMethod`, confidence, metadata (incl. multi-tool execution details).
  - Tool run: `ToolUsageContext` → name, input, output/result, success, duration, error (if any).

- **Key behaviors**
  - Minimal immediate history is sent to the LLM to bias retrieval via tools for recall.
  - Tool execution is AI-planned; follow-up completion always incorporates tool messages.
  - Costs and usage are tracked for both model calls and tools; web search cost is aggregated from tool metadata.



# SQL Engine AI Searcher

A natural language to SQL query engine powered by AI, built with Node.js, TypeScript, Express, and SQLite.

## Features

- 🤖 Natural language to SQL conversion using OpenAI
- 🔒 Read-only SQL execution with security checks
- 📊 Schema introspection and relationship mapping
- 🎯 Intelligent query result explanation
- 🛠️ RESTful API endpoints
- 📦 Complete tool registry system
- 📚 **Interactive Swagger/OpenAPI documentation**

## Quick Start

```bash
# Install dependencies
npm install

# Initialize database
npm run init-db

# Configure .env file with your OpenAI API key
# Start the server
npm run dev
```

**Access Swagger UI**: http://localhost:3000/api-docs

## Architecture

The system follows a tool-based architecture with 5 core tools:

1. **db_schema_introspect_tool** - Introspects database schema, tables, columns, and relationships
2. **db_sample_rows_tool** - Retrieves sample rows from tables for validation
3. **nl_to_sql_tool** - Converts natural language questions to parameterized SQL using OpenAI
4. **db_sql_query_tool** - Executes read-only SQL with safety checks
5. **result_explainer_tool** - Summarizes query results into concise explanations

## Database Schema

The system includes a sample e-commerce database with:
- Customers (3 records)
- Categories (3 records)
- Products (4 records)
- Orders (4 records)
- Order Items (5 records)
- Reviews (3 records)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env` file in the project root:

```env
PORT=3000
OPENAI_API_KEY=your_openai_api_key_here
DATABASE_PATH=./data/ecommerce.db
NODE_ENV=development
```

### 3. Initialize Database

```bash
npm run init-db
```

This will create the SQLite database with the e-commerce schema and seed data.

### 4. Start Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`

## 🚀 Interactive API Documentation (Swagger)

### Access Swagger UI

Once the server is running, visit:

```
http://localhost:3000/api-docs
```

### Features of Swagger UI

- **Try it out**: Test all API endpoints directly from the browser
- **Request examples**: Multiple pre-configured examples for each endpoint
- **Response schemas**: Detailed response structure documentation
- **Authentication**: No authentication required for this demo
- **Export OpenAPI spec**: Available at `/api-docs.json`

### Quick Swagger Test

1. Open http://localhost:3000/api-docs
2. Expand the "Query" section
3. Click "POST /api/query"
4. Click "Try it out"
5. Select an example (e.g., "Top products by revenue")
6. Click "Execute"
7. View the response below

## API Endpoints

### Health Check

```bash
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-03-15T10:00:00.000Z",
  "service": "sql-engine-ai-searcher"
}
```

### Get Database Schema

```bash
GET /api/schema
```

**Response:**
```json
{
  "success": true,
  "data": {
    "tables": [...],
    "relationships": [...],
    "rowCounts": {...}
  }
}
```

### Get Sample Rows

```bash
GET /api/sample/:table?limit=5
```

**Example:**
```bash
curl http://localhost:3000/api/sample/customers?limit=3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "rows": [
      {
        "customer_id": 1,
        "name": "Alice Johnson",
        "email": "alice@example.com",
        "city": "Austin",
        "state": "TX",
        "created_at": "2024-01-12T10:00:00Z"
      }
    ]
  }
}
```

### Natural Language Query

```bash
POST /api/query
Content-Type: application/json

{
  "question": "What are the top 3 products by revenue?"
}
```

**Response:**
```json
{
  "success": true,
  "answer": "Summary of results...",
  "data": {
    "columns": ["product_name", "revenue_cents"],
    "rows": [
      ["Mechanical Keyboard", 8999],
      ["Wireless Mouse", 7497],
      ["Ceramic Mug", 3897]
    ]
  },
  "explanation": {
    "summary": "The top product by revenue is the Mechanical Keyboard...",
    "followUps": ["Would you like to see revenue by category?"]
  },
  "executionSteps": [
    { "tool": "db_schema_introspect_tool", "duration": 5, "success": true },
    { "tool": "nl_to_sql_tool", "duration": 1200, "success": true },
    { "tool": "db_sql_query_tool", "duration": 3, "success": true },
    { "tool": "result_explainer_tool", "duration": 800, "success": true }
  ],
  "totalDuration": 2008
}
```

## Example Queries

### Count Queries
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How many customers are in the database?"}'
```

### Filtering Queries
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How many orders did Alice Johnson place?"}'
```

### Aggregation Queries
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the average rating per category?"}'
```

### Top-N Queries
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the top 3 products by revenue?"}'
```

## Testing

### 🎯 Best Way: Swagger UI

Visit http://localhost:3000/api-docs and test all endpoints interactively!

### Quick Test Script

Run the comprehensive test suite:

```bash
./test-api.sh
```

This will test all endpoints with various scenarios.

### Manual Testing

Test individual endpoints:

```bash
# Health check
curl http://localhost:3000/health

# Get schema
curl http://localhost:3000/api/schema | jq

# Sample data
curl http://localhost:3000/api/sample/products?limit=2 | jq

# Natural language query
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "Show me all orders with their customer names"}' | jq
```

## Security Features

- **Read-only SQL**: Only SELECT statements are allowed
- **SQL Injection Prevention**: Parameterized queries
- **Forbidden Keywords**: Blocks INSERT, UPDATE, DELETE, DROP, CREATE, ALTER, etc.
- **Single Statement**: Multiple statements not allowed
- **Input Validation**: All inputs are validated before processing

## Project Structure

```
src/
├── database/
│   ├── connection.ts       # Database connection management
│   └── init-db.ts          # Database initialization script
├── tools/
│   ├── db-schema-introspect-tool.ts
│   ├── db-sample-rows-tool.ts
│   ├── nl-to-sql-tool.ts
│   ├── db-sql-query-tool.ts
│   ├── result-explainer-tool.ts
│   └── tool-registry.ts    # Tool registration and execution
├── services/
│   └── query-processing-service.ts  # Main orchestration service
├── routes/
│   └── query-routes.ts     # API route definitions
├── types/
│   └── tools.ts            # TypeScript type definitions
├── app.ts                  # Express app configuration
└── index.ts                # Server entry point
```

## Type Checking

```bash
npm run type-check
```

## Technologies Used

- **Runtime**: Node.js
- **Language**: TypeScript
- **Web Framework**: Express.js
- **Database**: SQLite3 (better-sqlite3)
- **AI**: OpenAI GPT-4
- **API Documentation**: Swagger/OpenAPI 3.0
- **Tools**: tsx, cors, dotenv, swagger-ui-express

## Error Handling

All errors are returned in a consistent format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

## Performance

- Schema introspection: ~5ms
- SQL generation (OpenAI): ~1-2s
- SQL execution: <10ms for simple queries
- Result explanation (OpenAI): ~800ms-1s

Total query processing: ~2-3s

## Future Enhancements

- Add caching for schema introspection
- Support for multiple SQL candidates with validation
- Query history and analytics
- Rate limiting
- Authentication and authorization
- WebSocket support for real-time queries
- Query result pagination
- Custom database configuration

## License

MIT







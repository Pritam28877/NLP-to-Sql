# 🎯 SWAGGER API DOCUMENTATION - QUICK REFERENCE

## Access Swagger UI

```
http://localhost:3000/api-docs
```

## Visual Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  SQL Engine AI Searcher API                                     │
│  Version: 1.0.0                              [Authorize] [⚙️]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  🟢 Health                                                       │
│  └─ GET /health                Health check endpoint            │
│                                                                  │
│  🟡 Query                                                        │
│  └─ POST /api/query           Process natural language query    │
│                                                                  │
│  🔵 Schema                                                       │
│  └─ GET /api/schema           Get database schema               │
│                                                                  │
│  🔵 Sample                                                       │
│  └─ GET /api/sample/{table}   Get sample rows from a table      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## How to Test Each Endpoint

### 1. Health Check (No API Key Required)
```
┌───────────────────────────────────────────┐
│ GET /health                               │
├───────────────────────────────────────────┤
│ 1. Click to expand                        │
│ 2. Click "Try it out"                     │
│ 3. Click "Execute"                        │
│                                           │
│ Expected Response (200):                  │
│ {                                         │
│   "status": "ok",                         │
│   "timestamp": "2024-03-15T...",          │
│   "service": "sql-engine-ai-searcher"     │
│ }                                         │
└───────────────────────────────────────────┘
```

### 2. Schema (No API Key Required)
```
┌───────────────────────────────────────────┐
│ GET /api/schema                           │
├───────────────────────────────────────────┤
│ 1. Click to expand                        │
│ 2. Click "Try it out"                     │
│ 3. Click "Execute"                        │
│                                           │
│ Returns:                                  │
│ • 6 tables                                │
│ • Column definitions                      │
│ • Foreign key relationships               │
│ • Row counts                              │
└───────────────────────────────────────────┘
```

### 3. Sample Data (No API Key Required)
```
┌───────────────────────────────────────────┐
│ GET /api/sample/{table}                   │
├───────────────────────────────────────────┤
│ 1. Click to expand                        │
│ 2. Click "Try it out"                     │
│ 3. Select table from dropdown:            │
│    ├─ customers                           │
│    ├─ categories                          │
│    ├─ products                            │
│    ├─ orders                              │
│    ├─ order_items                         │
│    └─ reviews                             │
│ 4. Set limit (default: 5)                 │
│ 5. Click "Execute"                        │
└───────────────────────────────────────────┘
```

### 4. Natural Language Query (Requires OpenAI API Key)
```
┌───────────────────────────────────────────┐
│ POST /api/query                           │
├───────────────────────────────────────────┤
│ 1. Click to expand                        │
│ 2. Click "Try it out"                     │
│ 3. Select example from dropdown:          │
│    ├─ countCustomers                      │
│    ├─ topProducts                         │
│    ├─ customerOrders                      │
│    └─ avgRating                           │
│    OR type custom question                │
│ 4. Click "Execute"                        │
│                                           │
│ Response includes:                        │
│ • AI-generated answer                     │
│ • SQL query used                          │
│ • Query results                           │
│ • Explanation                             │
│ • Follow-up suggestions                   │
│ • Execution timing                        │
└───────────────────────────────────────────┘
```

## Pre-configured Examples

### Example 1: Count Customers
```json
{
  "question": "How many customers are in the database?"
}
```
**Expected Result**: Count of 3

### Example 2: Top Products
```json
{
  "question": "What are the top 3 products by revenue?"
}
```
**Expected Result**: Revenue ranking with dollar amounts

### Example 3: Customer Orders
```json
{
  "question": "How many orders did Alice Johnson place?"
}
```
**Expected Result**: Count of Alice's orders (2)

### Example 4: Average Rating
```json
{
  "question": "What is the average rating per category?"
}
```
**Expected Result**: Ratings grouped by category

## Response Structure

### Successful Query Response
```json
{
  "success": true,
  "answer": "Human-readable summary...",
  "data": {
    "columns": ["column1", "column2"],
    "rows": [
      ["value1", "value2"],
      ["value3", "value4"]
    ]
  },
  "explanation": {
    "summary": "Detailed explanation...",
    "followUps": ["Suggested question 1", "Suggested question 2"]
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

### Error Response
```json
{
  "success": false,
  "error": "Error message description"
}
```

## Swagger Features

### 1. Try It Out
- Interactive testing
- Real API calls
- Live responses

### 2. Request Examples
- Pre-configured queries
- Drop-down selection
- Easy to modify

### 3. Response Preview
- Formatted JSON
- Response headers
- Status codes

### 4. Curl Generation
- Auto-generated commands
- Copy to clipboard
- Use in terminal

### 5. Schema Models
- Click any schema (e.g., QueryResponse)
- See all fields
- View data types
- Check requirements

## Testing Workflow

```
┌──────────────┐
│ Start Server │
│ ./start.sh   │
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ Open Swagger UI  │
│ :3000/api-docs   │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Test Health      │
│ GET /health      │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Get Schema       │
│ GET /api/schema  │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Sample Data      │
│ GET /api/sample  │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ NL Query         │
│ POST /api/query  │
└──────────────────┘
```

## Export & Integration

### Export OpenAPI Spec
```
http://localhost:3000/api-docs.json
```

### Import to Postman
1. Download `/api-docs.json`
2. Open Postman
3. Import → File → Select JSON
4. All endpoints ready!

### Generate Client SDK
```bash
# TypeScript
openapi-generator-cli generate \
  -i http://localhost:3000/api-docs.json \
  -g typescript-fetch \
  -o ./client

# Python
openapi-generator-cli generate \
  -i http://localhost:3000/api-docs.json \
  -g python \
  -o ./client
```

## Common Issues

### Issue: Swagger UI not loading
**Solution**: 
```bash
# Check server is running
curl http://localhost:3000/health

# Restart server
npm run dev
```

### Issue: 500 error on /api/query
**Solution**: 
```bash
# Check OPENAI_API_KEY in .env
cat .env | grep OPENAI_API_KEY

# Set if missing
echo "OPENAI_API_KEY=sk-..." >> .env
```

### Issue: Database not found
**Solution**: 
```bash
# Re-initialize database
npm run init-db
```

## Best Practices

1. **Start with Health**: Always test `/health` first
2. **Understand Schema**: Review `/api/schema` before queries
3. **Use Examples**: Start with pre-configured examples
4. **Monitor Timing**: Check `executionSteps` for performance
5. **Test Errors**: Try invalid inputs to see error handling

## Quick Reference Commands

```bash
# Start server
npm run dev

# Start server (quick)
./start.sh

# Initialize database
npm run init-db

# Type check
npm run type-check

# Automated tests
./test-api.sh
```

## URLs Reference

| Endpoint | URL | Description |
|----------|-----|-------------|
| Swagger UI | http://localhost:3000/api-docs | Interactive documentation |
| OpenAPI JSON | http://localhost:3000/api-docs.json | OpenAPI spec |
| Health | http://localhost:3000/health | Health check |
| Schema | http://localhost:3000/api/schema | Database schema |
| Sample | http://localhost:3000/api/sample/:table | Sample data |
| Query | http://localhost:3000/api/query | NL to SQL |

## Example Curl Commands (from Swagger)

### Health Check
```bash
curl -X 'GET' \
  'http://localhost:3000/health' \
  -H 'accept: application/json'
```

### Natural Language Query
```bash
curl -X 'POST' \
  'http://localhost:3000/api/query' \
  -H 'accept: application/json' \
  -H 'Content-Type: application/json' \
  -d '{
  "question": "What are the top 3 products by revenue?"
}'
```

### Get Schema
```bash
curl -X 'GET' \
  'http://localhost:3000/api/schema' \
  -H 'accept: application/json'
```

### Sample Data
```bash
curl -X 'GET' \
  'http://localhost:3000/api/sample/customers?limit=3' \
  -H 'accept: application/json'
```

---

## 🎉 Start Testing Now!

1. **Start**: `./start.sh`
2. **Open**: http://localhost:3000/api-docs
3. **Test**: Try the examples!

**Happy Testing! 🚀**


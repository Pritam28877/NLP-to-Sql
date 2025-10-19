# Swagger/OpenAPI Documentation Guide

## Overview

The SQL Engine AI Searcher API includes comprehensive Swagger/OpenAPI 3.0 documentation that allows you to test all endpoints interactively from your browser.

## Access Swagger UI

Once the server is running (`npm run dev`), access Swagger UI at:

```
http://localhost:3000/api-docs
```

## Features

### 🎯 Interactive Testing
- **Try It Out**: Execute API calls directly from the browser
- **Real Responses**: See actual API responses in real-time
- **No Postman Needed**: Complete testing environment built-in

### 📝 Request Examples
Pre-configured examples for common queries:
- Count customers
- Top products by revenue
- Customer-specific queries
- Average ratings by category
- And more...

### 📋 Complete Documentation
- Request/Response schemas
- Parameter descriptions
- Error codes and messages
- Data type validation

### 🔄 Export OpenAPI Spec
Download the OpenAPI specification:
```
http://localhost:3000/api-docs.json
```

## How to Use Swagger UI

### 1. Testing the Query Endpoint

**Step-by-step:**

1. Navigate to http://localhost:3000/api-docs
2. Find the **Query** section (green POST button)
3. Click on `POST /api/query`
4. Click the **"Try it out"** button
5. In the Example dropdown, select one:
   - `countCustomers`: "How many customers are in the database?"
   - `topProducts`: "What are the top 3 products by revenue?"
   - `customerOrders`: "How many orders did Alice Johnson place?"
   - `avgRating`: "What is the average rating per category?"
6. Click **"Execute"**
7. Scroll down to see:
   - Response body (JSON)
   - Response headers
   - HTTP status code
   - Request duration

**Or manually enter your question:**
```json
{
  "question": "Show me all delivered orders with customer names"
}
```

### 2. Testing Schema Endpoint

1. Find the **Schema** section (blue GET button)
2. Click on `GET /api/schema`
3. Click **"Try it out"**
4. Click **"Execute"**
5. View complete database schema including:
   - All tables
   - Column definitions
   - Foreign key relationships
   - Row counts

### 3. Testing Sample Data Endpoint

1. Find the **Sample** section (blue GET button)
2. Click on `GET /api/sample/{table}`
3. Click **"Try it out"**
4. In **table** parameter, select from dropdown:
   - customers
   - categories
   - products
   - orders
   - order_items
   - reviews
5. Optionally adjust **limit** parameter (default: 5)
6. Click **"Execute"**
7. View sample rows from the selected table

### 4. Testing Health Check

1. Find the **Health** section
2. Click on `GET /health`
3. Click **"Try it out"**
4. Click **"Execute"**
5. Verify server is responding

## Example Responses

### Query Response (Success)
```json
{
  "success": true,
  "answer": "The top product by revenue is the Mechanical Keyboard at $89.99...",
  "data": {
    "columns": ["product_name", "revenue_cents"],
    "rows": [
      ["Mechanical Keyboard", 8999],
      ["Wireless Mouse", 7497],
      ["Ceramic Mug", 3897]
    ]
  },
  "explanation": {
    "summary": "The Mechanical Keyboard leads with $89.99 in revenue...",
    "followUps": ["Would you like to filter by date range?"]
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
  "error": "Question is required and must be a string"
}
```

## Tags and Organization

The API is organized into 4 main sections:

### 🟢 Health
- `/health` - System health check

### 🟡 Query  
- `POST /api/query` - Natural language query processing

### 🔵 Schema
- `GET /api/schema` - Database schema introspection

### 🔵 Sample
- `GET /api/sample/{table}` - Sample data retrieval

## Advanced Features

### Curl Command Generation

Swagger UI automatically generates curl commands for you:

1. Execute any endpoint
2. Look for the **Curl** tab in the response section
3. Copy the generated curl command
4. Use it in your terminal or scripts

Example generated curl:
```bash
curl -X 'POST' \
  'http://localhost:3000/api/query' \
  -H 'accept: application/json' \
  -H 'Content-Type: application/json' \
  -d '{
  "question": "What are the top 3 products by revenue?"
}'
```

### Request Duration Tracking

Every response includes timing information:
- Individual tool execution times
- Total request duration
- Helps identify performance bottlenecks

### Response Models

Click on any schema (like `QueryResponse`) to expand and see:
- All fields and types
- Required vs optional fields
- Nested object structures
- Example values

## Testing Scenarios

### Complete End-to-End Test Flow

**1. Health Check**
```
GET /health
Expected: 200 OK
```

**2. Get Schema**
```
GET /api/schema
Expected: 6 tables with relationships
```

**3. Sample Data**
```
GET /api/sample/customers?limit=2
Expected: 2 customer records
```

**4. Simple Query**
```
POST /api/query
Body: {"question": "How many customers are in the database?"}
Expected: Count of 3
```

**5. Complex Query**
```
POST /api/query
Body: {"question": "What are the top 3 products by revenue?"}
Expected: Product revenue rankings
```

## Error Testing

Test error handling with invalid inputs:

### Missing Required Field
```json
POST /api/query
Body: {}
Expected: 400 Bad Request
```

### Invalid Table Name
```
GET /api/sample/nonexistent
Expected: 500 Internal Server Error
```

### Malicious SQL (Should be blocked)
```json
POST /api/query
Body: {"question": "DROP TABLE customers"}
Expected: SQL query rejected
```

## Performance Monitoring

Use Swagger to monitor API performance:

1. Execute same query multiple times
2. Compare `totalDuration` values
3. Check individual `executionSteps` durations
4. Identify slow tools:
   - `nl_to_sql_tool`: Usually 1-2 seconds (OpenAI)
   - `result_explainer_tool`: Usually 0.8-1 second (OpenAI)
   - Database tools: Usually <10ms

## Integration with Other Tools

### Export to Postman
1. Download OpenAPI spec: `/api-docs.json`
2. Import into Postman
3. All endpoints ready to use

### Generate Client SDKs
Use OpenAPI Generator to create client libraries:
```bash
# Install openapi-generator
npm install @openapitools/openapi-generator-cli -g

# Generate TypeScript client
openapi-generator-cli generate \
  -i http://localhost:3000/api-docs.json \
  -g typescript-fetch \
  -o ./generated-client
```

## Best Practices

1. **Start with Health Check**: Always verify the server is running
2. **Explore Schema First**: Understand the database structure
3. **Use Examples**: Start with provided examples before custom queries
4. **Monitor Performance**: Check execution times for slow queries
5. **Test Error Cases**: Verify error handling works correctly

## Troubleshooting

### Swagger UI not loading
- Verify server is running: `curl http://localhost:3000/health`
- Check console for errors
- Clear browser cache

### 500 Errors on Query endpoint
- Ensure OPENAI_API_KEY is set in `.env`
- Check server logs for detailed errors
- Verify database is initialized: `npm run init-db`

### Slow Response Times
- OpenAI API calls take 1-2 seconds (normal)
- Check your internet connection
- Review `executionSteps` to identify bottlenecks

## Summary

Swagger UI provides a complete, interactive testing environment for the SQL Engine AI Searcher API. It's the **recommended way** to:
- Test all endpoints
- Understand API behavior
- Generate code examples
- Monitor performance
- Debug issues

**Start here**: http://localhost:3000/api-docs


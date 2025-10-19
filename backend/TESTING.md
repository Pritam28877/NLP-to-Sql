# API Testing Guide

## Prerequisites

1. Server must be running: `npm run dev`
2. Database must be initialized: `npm run init-db`
3. OPENAI_API_KEY must be set in `.env`

## Quick Tests

### 1. Health Check (No API Key Required)

```bash
curl http://localhost:3000/health
```

Expected: `{"status":"ok",...}`

---

### 2. Schema Introspection (No API Key Required)

```bash
curl http://localhost:3000/api/schema
```

Expected: Schema with 6 tables (customers, categories, products, orders, order_items, reviews)

---

### 3. Sample Rows (No API Key Required)

```bash
# Get sample customers
curl http://localhost:3000/api/sample/customers?limit=3

# Get sample products
curl http://localhost:3000/api/sample/products
```

Expected: Array of sample rows from the specified table

---

### 4. Natural Language Queries (Requires OpenAI API Key)

#### Simple Count Query

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How many customers are in the database?"}'
```

Expected: Count of 3 customers

---

#### Customer-Specific Query

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How many orders did Alice Johnson place?"}'
```

Expected: Count of Alice's orders (2)

---

#### Revenue Analysis

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the top 3 products by revenue?"}'
```

Expected: Products ranked by revenue from order_items

---

#### Aggregation Query

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the average rating per category?"}'
```

Expected: Average ratings grouped by category

---

#### Join Query

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "Show me all delivered orders with customer names"}'
```

Expected: Orders with status='delivered' joined with customer information

---

### 5. Error Handling Tests

#### Invalid Table

```bash
curl http://localhost:3000/api/sample/nonexistent
```

Expected: `{"success":false,"error":"Table 'nonexistent' does not exist"}`

---

#### Missing Question

```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{}'
```

Expected: `{"success":false,"error":"Question is required and must be a string"}`

---

#### Invalid Endpoint

```bash
curl http://localhost:3000/api/invalid
```

Expected: `{"success":false,"error":"Endpoint not found"}`

---

## Automated Test Suite

Run all tests at once:

```bash
./test-api.sh
```

This script will:
- Test all endpoints
- Verify error handling
- Display colored output for pass/fail
- Show response times

---

## Response Format

All successful responses follow this format:

```json
{
  "success": true,
  "data": { ... },
  "answer": "Human-readable summary",
  "explanation": {
    "summary": "Detailed explanation",
    "followUps": ["Suggested questions"]
  },
  "executionSteps": [
    { "tool": "tool_name", "duration": 123, "success": true }
  ],
  "totalDuration": 456
}
```

Error responses:

```json
{
  "success": false,
  "error": "Error message"
}
```

---

## Sample Natural Language Questions

Try these questions:

- "How many customers are in the database?"
- "What are the top 3 products by revenue?"
- "Show me all orders with their customer names"
- "What is the average rating per category?"
- "How many orders did Alice Johnson place?"
- "Which products have the highest ratings?"
- "Show me all products in the Electronics category"
- "What is the total revenue from all orders?"
- "Which customer has placed the most orders?"
- "Show me all reviews with rating above 4"

---

## Security Tests

These should all be rejected:

```bash
# Try to INSERT (should fail)
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "INSERT INTO customers VALUES (99, test, test@test.com, LA, CA, 2024-01-01)"}'

# Try to DROP (should fail)
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "DROP TABLE customers"}'

# Try to UPDATE (should fail)
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "UPDATE customers SET name = hacker WHERE customer_id = 1"}'
```

All should return: `"SQL query rejected: ..."`

---

## Debugging

If queries fail, check:

1. **Server running?** `lsof -i :3000`
2. **Database exists?** `ls -la data/ecommerce.db`
3. **OpenAI API key set?** `echo $OPENAI_API_KEY` or check `.env`
4. **Check logs** in the terminal running `npm run dev`

---

## Performance Expectations

| Operation | Expected Time |
|-----------|--------------|
| Health check | < 5ms |
| Schema introspection | < 10ms |
| Sample rows | < 5ms |
| NL to SQL (OpenAI) | 1-2 seconds |
| SQL execution | < 10ms |
| Result explanation (OpenAI) | 0.8-1 second |
| **Total query** | **2-3 seconds** |

---

## Next Steps

1. Start the server: `npm run dev`
2. Test basic endpoints (no API key needed)
3. Add OpenAI API key to `.env`
4. Test natural language queries
5. Run full test suite: `./test-api.sh`







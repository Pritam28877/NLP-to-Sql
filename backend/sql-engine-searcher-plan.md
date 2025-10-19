### SQL Engine Searcher — Learning Plan and DB Spec

This document outlines a minimal, production-shaped plan to build a SQL engine searcher that answers natural-language questions over a relational database using tools integrated with your existing orchestration described in `ai-tool-arc.md`.

---

### Objectives

- Convert natural-language questions into safe, parameterized SQL.
- Execute queries via a tool layer and return concise, explainable answers.
- Keep default behavior read-only; writes disabled in learning mode.
- Provide a tiny relational schema with realistic seed data for experimentation.

---

### High-Level Architecture (aligned with `ai-tool-arc.md`)

- Intent analysis produces a `toolExecutionPlan` that usually runs:
  - `db_schema_introspect_tool` (to understand tables/columns/relations)
  - `nl_to_sql_tool` (propose 1–3 candidate SQL queries)
  - `db_sql_query_tool` (execute read-only SQL)
  - `result_explainer_tool` (summarize rows; propose follow-ups)
- Execution strategy is often sequential/conditional: schema → generate SQL → execute → explain.
- Tool messages are synthesized and then included in the final assistant response.

---

### Minimal Learning Database

Target engine: SQLite (portable, zero-setup). The SQL below also works with most Postgres/MySQL variants with minor changes.

Schema theme: small e-commerce slice.

```sql
-- Drop tables to allow re-runs during learning
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;

-- Core dimension tables
CREATE TABLE customers (
  customer_id     INTEGER PRIMARY KEY,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  city            TEXT,
  state           TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE categories (
  category_id     INTEGER PRIMARY KEY,
  category_name   TEXT NOT NULL UNIQUE
);

CREATE TABLE products (
  product_id      INTEGER PRIMARY KEY,
  product_name    TEXT NOT NULL,
  category_id     INTEGER NOT NULL,
  price_cents     INTEGER NOT NULL,
  active          INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

-- Fact tables
CREATE TABLE orders (
  order_id        INTEGER PRIMARY KEY,
  customer_id     INTEGER NOT NULL,
  order_date      TEXT NOT NULL,
  status          TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE order_items (
  order_item_id   INTEGER PRIMARY KEY,
  order_id        INTEGER NOT NULL,
  product_id      INTEGER NOT NULL,
  quantity        INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);

-- Optional feedback table to enable sentiment/quality questions
CREATE TABLE reviews (
  review_id       INTEGER PRIMARY KEY,
  product_id      INTEGER NOT NULL,
  customer_id     INTEGER NOT NULL,
  rating          INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text     TEXT,
  created_at      TEXT NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(product_id),
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Seed data (small but relationally rich)
INSERT INTO customers (customer_id, name, email, city, state, created_at) VALUES
  (1, 'Alice Johnson', 'alice@example.com', 'Austin', 'TX', '2024-01-12T10:00:00Z'),
  (2, 'Bob Smith', 'bob@example.com', 'Seattle', 'WA', '2024-02-03T12:30:00Z'),
  (3, 'Carol Lee', 'carol@example.com', 'New York', 'NY', '2024-02-18T09:15:00Z');

INSERT INTO categories (category_id, category_name) VALUES
  (1, 'Electronics'),
  (2, 'Books'),
  (3, 'Home');

INSERT INTO products (product_id, product_name, category_id, price_cents, active) VALUES
  (1, 'Wireless Mouse', 1, 2499, 1),
  (2, 'Mechanical Keyboard', 1, 8999, 1),
  (3, 'Novel: The Great Tale', 2, 1599, 1),
  (4, 'Ceramic Mug', 3, 1299, 1);

INSERT INTO orders (order_id, customer_id, order_date, status) VALUES
  (101, 1, '2024-03-01', 'shipped'),
  (102, 1, '2024-03-10', 'delivered'),
  (103, 2, '2024-03-11', 'delivered'),
  (104, 3, '2024-03-15', 'processing');

INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price_cents) VALUES
  (1001, 101, 1, 1, 2499),
  (1002, 101, 3, 2, 1599),
  (1003, 102, 2, 1, 8999),
  (1004, 103, 4, 3, 1299),
  (1005, 104, 1, 2, 2499);

INSERT INTO reviews (review_id, product_id, customer_id, rating, review_text, created_at) VALUES
  (5001, 1, 1, 5, 'Great mouse, very responsive.', '2024-03-05T08:00:00Z'),
  (5002, 3, 1, 3, 'Story was okay, a bit slow.', '2024-03-12T14:20:00Z'),
  (5003, 4, 2, 4, 'Solid mug, keeps heat.', '2024-03-13T10:45:00Z');
```

Notes
- Monetary values stored as integer cents for precision.
- Use `TEXT` timestamps to keep SQLite simple; adapt to `TIMESTAMP` in Postgres.
- `active` on `products` allows filtering soft-deactivated items.

---

### Tooling Plan (function-calling layer)

All tools return JSON with `success`, `data|error`, and timing metadata to align with the Tool Registry expectations in `ai-tool-arc.md`.

1) db_schema_introspect_tool

Purpose: Surface tables, columns, PK/FK relationships, and minimal stats to help the LLM form correct SQL.

Input JSON
```json
{
  "includeRowCounts": true
}
```

Output JSON (example shape)
```json
{
  "success": true,
  "data": {
    "tables": [
      {"name": "customers", "columns": [
        {"name": "customer_id", "type": "INTEGER", "pk": true},
        {"name": "name", "type": "TEXT"},
        {"name": "email", "type": "TEXT", "unique": true}
      ]},
      {"name": "orders", "columns": [
        {"name": "order_id", "type": "INTEGER", "pk": true},
        {"name": "customer_id", "type": "INTEGER", "fk": {"table": "customers", "column": "customer_id"}}
      ]}
    ],
    "relationships": [
      {"from": "orders.customer_id", "to": "customers.customer_id"}
    ]
  }
}
```

2) db_sample_rows_tool

Purpose: Provide a small sample of rows to validate understanding, never for final answers.

Input JSON
```json
{ "table": "orders", "limit": 5 }
```

Output JSON
```json
{ "success": true, "data": { "rows": [ {"order_id": 101, "customer_id": 1, "status": "shipped"} ] } }
```

3) nl_to_sql_tool

Purpose: Generate 1–3 candidate, parameterized, READ-ONLY SQL queries with reasoning and a schema-aware join plan.

Input JSON
```json
{
  "question": "What are the top 3 products by total revenue?",
  "schema": { /* from db_schema_introspect_tool */ }
}
```

Output JSON
```json
{
  "success": true,
  "data": {
    "candidates": [
      {
        "sql": "SELECT p.product_name, SUM(oi.quantity * oi.unit_price_cents) AS revenue_cents ... ORDER BY revenue_cents DESC LIMIT 3",
        "parameters": {},
        "justification": "Join order_items→products; aggregate revenue; limit 3.",
        "riskNotes": ["Ensure only delivered orders if required by question context."]
      }
    ]
  }
}
```

Constraints
- Only SELECT statements; reject any DDL/DML.
- Prefer explicit joins; avoid SELECT *.
- Use stable ordering when returning top-N.

4) db_sql_query_tool

Purpose: Execute a single, read-only SQL statement with optional parameters; return rows and basic profiling.

Input JSON
```json
{
  "sql": "SELECT ...",
  "parameters": {}
}
```

Output JSON
```json
{
  "success": true,
  "data": { "columns": ["product_name", "revenue_cents"], "rows": [["Wireless Mouse", 2499]] },
  "durationMs": 4
}
```

Safety
- Reject if SQL contains forbidden verbs (INSERT/UPDATE/DELETE/ALTER/DROP/PRAGMA, etc.).

5) result_explainer_tool

Purpose: Summarize tabular results into short, accurate explanations with unit handling and optional follow-ups.

Input JSON
```json
{ "columns": ["product_name", "revenue_cents"], "rows": [["Wireless Mouse", 2499]] }
```

Output JSON
```json
{ "success": true, "data": { "summary": "Wireless Mouse leads revenue.", "followUps": ["Filter to last 30 days?"] } }
```

---

### Example Natural-Language → SQL (no static results)

1) "How many orders did Alice Johnson place?"
```sql
SELECT COUNT(*) AS order_count
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE c.name = :customer_name;
-- parameters: { ":customer_name": "Alice Johnson" }
```

2) "Top 3 products by revenue"
```sql
SELECT p.product_name,
       SUM(oi.quantity * oi.unit_price_cents) AS revenue_cents
FROM order_items oi
JOIN products p ON p.product_id = oi.product_id
JOIN orders o ON o.order_id = oi.order_id
WHERE o.status IN ('shipped','delivered')
GROUP BY p.product_id, p.product_name
ORDER BY revenue_cents DESC
LIMIT 3;
```

3) "Average rating per category"
```sql
SELECT cat.category_name,
       AVG(r.rating) AS avg_rating
FROM reviews r
JOIN products p ON p.product_id = r.product_id
JOIN categories cat ON cat.category_id = p.category_id
GROUP BY cat.category_name
ORDER BY avg_rating DESC;
```

---

### Evaluation & Learning Suggestions

- Verify that generated SQL only references existing tables/columns from introspection.
- Prefer tighter filters when the question implies time ranges or order states.
- Compare multiple candidate SQLs for consistency; execute the safest.
- Keep a strict allowlist for SQL verbs and functions; log rejected attempts for learning.

---

### Next Steps

1) Implement the five tools above using your Tool Registry skeleton (`src/tools/*`).
2) Add a `query` intent in `IntentAnalysisService` prompting schema introspection → candidate SQL → execute → explain.
3) Wire `src/routes/chat.ts` to allow a mode flag `useDbTools=true` for DB questions.
4) Optionally add a `table_summary_tool` that computes cardinalities and top-k value distributions per column to improve SQL generation quality.



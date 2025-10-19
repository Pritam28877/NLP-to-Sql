# Environment Configuration Guide

## Required Environment Variables

Create a `.env` file in the project root with the following variables:

### Basic Configuration

```env
# Server Configuration
PORT=3000

# Database Configuration
DATABASE_PATH=./data/ecommerce.db

# Environment
NODE_ENV=development
```

### OpenAI Configuration (Optional for Basic Testing)

```env
# OpenAI API Key (required only for natural language query endpoint)
OPENAI_API_KEY=sk-your-openai-api-key-here
```

## Configuration Behavior

### ✅ Without OPENAI_API_KEY

The server will **start successfully** but with limited functionality:

**Working Endpoints:**
- ✅ `GET /health` - Health check
- ✅ `GET /api-docs` - Swagger UI
- ✅ `GET /api/schema` - Database schema introspection
- ✅ `GET /api/sample/:table` - Sample data retrieval

**Limited Endpoints:**
- ⚠️ `POST /api/query` - Natural language queries will return an error:
  ```json
  {
    "success": false,
    "error": "OPENAI_API_KEY environment variable is required. Please set it in your .env file."
  }
  ```

### ✅ With OPENAI_API_KEY

All endpoints work fully:
- ✅ All basic endpoints (health, schema, sample)
- ✅ `POST /api/query` - Full natural language to SQL conversion with AI explanations

## Quick Setup

### Option 1: Copy Example File

```bash
# Copy the example file
cp .env.example .env

# Edit with your API key
nano .env  # or use your preferred editor
```

### Option 2: Create Manually

```bash
# Create .env file
cat > .env << EOF
PORT=3000
DATABASE_PATH=./data/ecommerce.db
NODE_ENV=development
OPENAI_API_KEY=your-api-key-here
EOF
```

### Option 3: Use Without OpenAI (Testing Only)

```bash
# Create minimal .env
cat > .env << EOF
PORT=3000
DATABASE_PATH=./data/ecommerce.db
NODE_ENV=development
EOF

# Start server - basic endpoints will work
npm run dev
```

## Getting an OpenAI API Key

1. Go to https://platform.openai.com/
2. Sign up or log in
3. Navigate to API keys section
4. Create a new API key
5. Copy the key (starts with `sk-`)
6. Add to your `.env` file

## Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 3000 | Server port |
| `DATABASE_PATH` | No | ./data/ecommerce.db | SQLite database path |
| `NODE_ENV` | No | development | Environment (development/production) |
| `OPENAI_API_KEY` | No* | - | OpenAI API key for NL queries |

\* Required only for natural language query functionality

## Testing Without OpenAI

You can test most of the backend without an OpenAI API key:

```bash
# 1. Start server (will show warnings but work)
npm run dev

# 2. Test health endpoint
curl http://localhost:3000/health

# 3. Test schema endpoint
curl http://localhost:3000/api/schema

# 4. Test sample data
curl http://localhost:3000/api/sample/customers

# 5. Access Swagger UI
open http://localhost:3000/api-docs
```

## Warning Messages

When starting without `OPENAI_API_KEY`, you'll see:

```
⚠️  OPENAI_API_KEY not set - nl_to_sql_tool will return errors when called
⚠️  OPENAI_API_KEY not set - result_explainer_tool will return errors when called
```

This is **normal** and expected. The server will continue to work for all non-OpenAI endpoints.

## Production Configuration

For production deployment, consider:

```env
PORT=8080
DATABASE_PATH=/var/lib/sql-engine/ecommerce.db
NODE_ENV=production
OPENAI_API_KEY=sk-prod-your-key-here

# Optional production settings
LOG_LEVEL=info
RATE_LIMIT_MAX=100
```

## Security Notes

1. **Never commit `.env` to version control**
   - Already in `.gitignore`
   - Contains sensitive API keys

2. **Rotate API keys regularly**
   - Change OpenAI key periodically
   - Use different keys for dev/prod

3. **Use environment-specific files**
   - `.env.development`
   - `.env.production`
   - `.env.test`

## Troubleshooting

### Server Won't Start

```bash
# Check if .env exists
ls -la .env

# If not, create it
cp .env.example .env
```

### Port Already in Use

```bash
# Change PORT in .env
echo "PORT=3001" >> .env

# Or kill existing process
lsof -ti:3000 | xargs kill
```

### Database Not Found

```bash
# Initialize database
npm run init-db
```

### OpenAI Errors

```bash
# Verify API key is set
grep OPENAI_API_KEY .env

# Test key validity (requires OpenAI CLI or Postman)
# If invalid, get a new key from OpenAI dashboard
```

## Example .env Files

### Minimal (No OpenAI)
```env
PORT=3000
DATABASE_PATH=./data/ecommerce.db
NODE_ENV=development
```

### Full Development
```env
PORT=3000
DATABASE_PATH=./data/ecommerce.db
NODE_ENV=development
OPENAI_API_KEY=sk-dev-abc123...
```

### Production
```env
PORT=8080
DATABASE_PATH=/var/lib/sql-engine/production.db
NODE_ENV=production
OPENAI_API_KEY=sk-prod-xyz789...
```

## Summary

- ✅ Server starts **without** OpenAI API key (graceful degradation)
- ✅ Basic endpoints work without API key
- ✅ Natural language queries require API key
- ✅ Clear error messages when API key missing
- ✅ All endpoints testable via Swagger UI

**Start testing now:** Even without an API key, you can explore the database schema, sample data, and test the REST API structure via Swagger!


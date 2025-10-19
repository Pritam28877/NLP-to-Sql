#!/bin/bash

echo "=========================================="
echo "SQL Engine AI Searcher - Quick Start"
echo "=========================================="
echo ""

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check if database exists
if [ ! -f "data/ecommerce.db" ]; then
    echo "🗄️  Initializing database..."
    npm run init-db
    echo ""
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  Warning: .env file not found!"
    echo "Please create .env file with your OPENAI_API_KEY"
    echo "You can copy .env.example and update it."
    echo ""
    read -p "Press enter to continue anyway..."
fi

echo "🚀 Starting server..."
echo ""
echo "================================================"
echo "  Access points:"
echo "================================================"
echo "  📚 Swagger UI:    http://localhost:3000/api-docs"
echo "  📊 Health Check:  http://localhost:3000/health"
echo "  🔍 Query API:     http://localhost:3000/api/query"
echo "  📋 Schema API:    http://localhost:3000/api/schema"
echo "================================================"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm run dev


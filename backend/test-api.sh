#!/bin/bash

# SQL Engine AI Searcher - API Test Suite
# Make sure the server is running (npm run dev) before running this script

BASE_URL="http://localhost:3000"
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "SQL Engine AI Searcher - API Tests"
echo "=========================================="
echo ""

# Function to test endpoint
test_endpoint() {
  local method=$1
  local endpoint=$2
  local data=$3
  local description=$4
  
  echo -e "${YELLOW}Testing:${NC} $description"
  echo "Endpoint: $method $endpoint"
  
  if [ "$method" == "GET" ]; then
    response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint")
  else
    response=$(curl -s -w "\n%{http_code}" -X "$method" \
      -H "Content-Type: application/json" \
      -d "$data" \
      "$BASE_URL$endpoint")
  fi
  
  status_code=$(echo "$response" | tail -n 1)
  body=$(echo "$response" | sed '$d')
  
  if [ "$status_code" -ge 200 ] && [ "$status_code" -lt 300 ]; then
    echo -e "${GREEN}✓ PASSED${NC} (HTTP $status_code)"
    echo "Response:"
    echo "$body" | jq '.' 2>/dev/null || echo "$body"
  else
    echo -e "${RED}✗ FAILED${NC} (HTTP $status_code)"
    echo "Response:"
    echo "$body"
  fi
  
  echo ""
  echo "------------------------------------------"
  echo ""
}

# Test 1: Health Check
test_endpoint "GET" "/health" "" "Health Check"

# Test 2: Get Schema
test_endpoint "GET" "/api/schema" "" "Get Database Schema"

# Test 3: Get Sample Rows
test_endpoint "GET" "/api/sample/customers?limit=3" "" "Get Sample Customers"

# Test 4: Natural Language Query - Simple Count
test_endpoint "POST" "/api/query" \
  '{"question": "How many customers are in the database?"}' \
  "NL Query: Count Customers"

# Test 5: Natural Language Query - Top Products
test_endpoint "POST" "/api/query" \
  '{"question": "What are the top 3 products by revenue?"}' \
  "NL Query: Top Products by Revenue"

# Test 6: Natural Language Query - Customer Orders
test_endpoint "POST" "/api/query" \
  '{"question": "How many orders did Alice Johnson place?"}' \
  "NL Query: Alice Johnson Orders"

# Test 7: Natural Language Query - Average Rating
test_endpoint "POST" "/api/query" \
  '{"question": "What is the average rating per category?"}' \
  "NL Query: Average Rating per Category"

# Test 8: Sample from different table
test_endpoint "GET" "/api/sample/products" "" "Get Sample Products"

# Test 9: Error handling - Invalid table
test_endpoint "GET" "/api/sample/nonexistent" "" "Error Test: Invalid Table"

# Test 10: Error handling - Missing question
test_endpoint "POST" "/api/query" '{}' "Error Test: Missing Question"

echo "=========================================="
echo "Test Suite Complete"
echo "=========================================="


#!/bin/bash

set -e

echo "=== Claude Proxy Test Suite ==="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if server is running
if ! curl -s http://localhost:3001/health > /dev/null; then
  echo -e "${RED}Error: Server not running${NC}"
  echo "Start with: pnpm dev"
  exit 1
fi

echo -e "${GREEN}✓${NC} Server is running"

# Test health endpoint
echo ""
echo -e "${BLUE}Testing health endpoint...${NC}"
HEALTH=$(curl -s http://localhost:3001/health)
if echo "$HEALTH" | grep -q '"status":"ok"'; then
  echo -e "${GREEN}✓${NC} Health check passed"
else
  echo -e "${RED}✗${NC} Health check failed"
  exit 1
fi

# Test stats API endpoints
echo ""
echo -e "${BLUE}Testing stats API endpoints...${NC}"

# Summary
if curl -s http://localhost:3001/api/stats/summary | grep -q '"totalRequests"'; then
  echo -e "${GREEN}✓${NC} Summary endpoint works"
else
  echo -e "${RED}✗${NC} Summary endpoint failed"
  exit 1
fi

# Daily
if curl -s 'http://localhost:3001/api/stats/daily?days=7' | grep -q '"days"'; then
  echo -e "${GREEN}✓${NC} Daily endpoint works"
else
  echo -e "${RED}✗${NC} Daily endpoint failed"
  exit 1
fi

# Weekly
if curl -s 'http://localhost:3001/api/stats/weekly?weeks=4' | grep -q '"weeks"'; then
  echo -e "${GREEN}✓${NC} Weekly endpoint works"
else
  echo -e "${RED}✗${NC} Weekly endpoint failed"
  exit 1
fi

# Backend distribution
if curl -s http://localhost:3001/api/stats/backend-distribution | grep -q '"anthropic"'; then
  echo -e "${GREEN}✓${NC} Backend distribution endpoint works"
else
  echo -e "${RED}✗${NC} Backend distribution endpoint failed"
  exit 1
fi

# Test 404 handler
echo ""
echo -e "${BLUE}Testing 404 handler...${NC}"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/nonexistent)
if [ "$STATUS" = "404" ]; then
  echo -e "${GREEN}✓${NC} 404 handler works"
else
  echo -e "${RED}✗${NC} 404 handler failed (got $STATUS)"
  exit 1
fi

# Test missing API key
echo ""
echo -e "${BLUE}Testing auth validation...${NC}"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3001/v1/messages \
  -H "content-type: application/json" \
  -d '{"model":"claude-sonnet-4-20250514","max_tokens":10,"messages":[{"role":"user","content":"test"}]}')
if [ "$STATUS" = "401" ]; then
  echo -e "${GREEN}✓${NC} Missing API key returns 401"
else
  echo -e "${RED}✗${NC} Auth validation failed (got $STATUS)"
  exit 1
fi

# Test missing model
echo ""
echo -e "${BLUE}Testing request validation...${NC}"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: test-key" \
  -H "content-type: application/json" \
  -d '{"max_tokens":10,"messages":[{"role":"user","content":"test"}]}')
if [ "$STATUS" = "400" ]; then
  echo -e "${GREEN}✓${NC} Missing model returns 400"
else
  echo -e "${RED}✗${NC} Request validation failed (got $STATUS)"
  exit 1
fi

echo ""
echo -e "${GREEN}All tests passed!${NC}"
echo ""
echo "View dashboard: http://localhost:3001/ui"

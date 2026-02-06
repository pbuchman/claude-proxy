#!/bin/bash

set -e

echo "=== Claude Proxy Routing Test ==="
echo ""

if [ -z "$ANTHROPIC_API_KEY" ]; then
  echo "Error: ANTHROPIC_API_KEY environment variable not set"
  echo "Set it with: export ANTHROPIC_API_KEY=sk-ant-..."
  exit 1
fi

if ! curl -s http://localhost:3001/health > /dev/null; then
  echo "Error: Server not running"
  echo "Start with: pnpm dev"
  exit 1
fi

echo "This will make 2 real API calls:"
echo "1. Sonnet request (should route to Z.ai)"
echo "2. Opus request (should route to Anthropic)"
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 0
fi

echo ""
echo "Testing Sonnet routing (Z.ai backend)..."
SONNET_RESPONSE=$(curl -s -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-20250514",
    "max_tokens": 50,
    "messages": [{"role": "user", "content": "Say hello in exactly 3 words."}]
  }')

if echo "$SONNET_RESPONSE" | grep -q '"type":"message"'; then
  echo "✓ Sonnet request successful"
else
  echo "✗ Sonnet request failed"
  echo "$SONNET_RESPONSE"
fi

echo ""
echo "Testing Opus routing (Anthropic backend)..."
OPUS_RESPONSE=$(curl -s -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-4-5-20251101",
    "max_tokens": 50,
    "messages": [{"role": "user", "content": "Say hello in exactly 3 words."}]
  }')

if echo "$OPUS_RESPONSE" | grep -q '"type":"message"'; then
  echo "✓ Opus request successful"
else
  echo "✗ Opus request failed"
  echo "$OPUS_RESPONSE"
fi

echo ""
echo "Check logs to verify backends:"
tail -n 2 logs/requests.jsonl | jq -r '"  " + .model + " → " + .backend'

echo ""
echo "View full stats: pnpm stats"
echo "View dashboard: http://localhost:3001/ui"

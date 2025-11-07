#!/bin/bash

BASE_URL="http://localhost:3000"

echo "=== Testing API ==="
echo ""

# 1. Register
echo "1. Registering user..."
REGISTER_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com"
  }')

echo "$REGISTER_RESPONSE" | jq '.'
API_KEY=$(echo "$REGISTER_RESPONSE" | jq -r '.data.api_key')
CLIENT_ID=$(echo "$REGISTER_RESPONSE" | jq -r '.data.client_id')

if [ "$API_KEY" = "null" ] || [ -z "$API_KEY" ]; then
  echo "Error: Failed to register user"
  exit 1
fi

echo ""
echo "API Key: $API_KEY"
echo "Client ID: $CLIENT_ID"
echo ""

# 2. Login
echo "2. Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{
    \"client_id\": \"$CLIENT_ID\",
    \"api_key\": \"$API_KEY\"
  }")

echo "$LOGIN_RESPONSE" | jq '.'
TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.data.token')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo "Error: Failed to login"
  exit 1
fi

echo ""
echo "JWT Token: $TOKEN"
echo ""

# 3. Get Profile
echo "3. Getting profile..."
PROFILE_RESPONSE=$(curl -s -X GET $BASE_URL/api/auth/profile \
  -H "Authorization: Bearer $TOKEN")

echo "$PROFILE_RESPONSE" | jq '.'
echo ""

# 4. Health Check
echo "4. Health check..."
curl -s -X GET $BASE_URL/health | jq '.'
echo ""

# 5. Log Request
echo "5. Logging request..."
LOG_RESPONSE=$(curl -s -X POST $BASE_URL/api/logs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "endpoint": "/api/test",
    "method": "GET"
  }')
echo "$LOG_RESPONSE" | jq '.'
echo ""

echo "=== Testing Complete ==="


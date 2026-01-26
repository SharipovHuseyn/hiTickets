#!/bin/bash
# Test script for verifying Cache-Control headers

echo "Testing Cache-Control headers on frontend API endpoints"
echo "=========================================================="
echo ""

BASE_URL="${1:-http://localhost:5173}"

echo "1. Testing /api/flights/calendar"
curl -I "$BASE_URL/api/flights/calendar?origin=MOW&destination=LED&month=2026-02" 2>/dev/null | grep -i "cache-control"
echo ""

echo "2. Testing /api/flights/directions"
curl -I "$BASE_URL/api/flights/directions?origin=MOW&mode=upcoming" 2>/dev/null | grep -i "cache-control"
echo ""

echo "3. Testing /api/flights/country-cards"
curl -I "$BASE_URL/api/flights/country-cards?origin=MOW" 2>/dev/null | grep -i "cache-control"
echo ""

echo "=========================================================="
echo "Expected values:"
echo "  - calendar: s-maxage=86400, stale-while-revalidate=172800 (24h + 48h SWR)"
echo "  - directions: s-maxage=604800, stale-while-revalidate=1209600 (7d + 14d SWR)"
echo "  - country-cards: s-maxage=604800, stale-while-revalidate=1209600 (7d + 14d SWR)"

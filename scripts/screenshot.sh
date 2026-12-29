#!/usr/bin/env bash
set -euo pipefail
BASE="${1:-http://localhost:3400}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
PROFILE="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"
shot() {
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=9000 --user-data-dir="$PROFILE" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $1"
}
shot 01-landing 1440 1180 "$BASE/"
shot 02-login 1440 980 "$BASE/login"
"$CHROME" --headless=new --disable-gpu --no-sandbox --user-data-dir="$PROFILE" --window-size=900,700 --virtual-time-budget=3000 --screenshot=/tmp/_warm.png "$BASE/login/demo/admin" 2>/dev/null
shot 03-dashboard 1440 1000 "$BASE/app"
shot 04-catalog 1440 1200 "$BASE/app/courses"
shot 05-course 1440 1100 "$BASE/app/course/1"
shot 06-checkout 1440 900 "$BASE/app/checkout?course=1"
shot 07-player 1440 1000 "$BASE/app/player?course=3"
shot 08-quiz 1440 900 "$BASE/app/quiz?course=3"
shot 09-assignments 1440 900 "$BASE/app/assignments"
shot 10-live 1440 900 "$BASE/app/live"
shot 11-community 1440 1000 "$BASE/app/community"
shot 12-certificates 1440 1000 "$BASE/app/certificates"
shot 13-studio 1440 1100 "$BASE/app/studio"
shot 14-admin 1440 1100 "$BASE/app/admin"
shot 15-mobile-student 460 900 "$BASE/m/student"
shot 16-mobile-teacher 460 900 "$BASE/m/teacher"
shot 20-w768 768 1000 "$BASE/"
shot 21-w1024 1024 1000 "$BASE/"
shot 22-w1920 1920 1000 "$BASE/"
rm -rf "$PROFILE"

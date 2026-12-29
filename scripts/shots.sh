#!/usr/bin/env bash
# Regenerate docs/screenshots: creates a demo course + lesson + team member through
# the real forms, captures every screen, then deletes them again.
set -euo pipefail
BASE="${1:-http://localhost:3400}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/screenshots"
CHROME="${CHROME:-google-chrome}"
JAR="$(mktemp)"
mkdir -p "$OUT"
shot() { local prof; prof="$(mktemp -d)"; "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=5000 --user-data-dir="$prof" --window-size="$2,$3" --screenshot="$OUT/$1.png" "$4" >/dev/null 2>&1; rm -rf "$prof"; echo "saved $1.png"; }
admin() { echo "$BASE/login/demo/admin?next=$1"; }
q() { python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$1"; }
db() { node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('$ROOT/data/academy.db');console.log(d.prepare(process.argv[1]).get().id)" "$1"; }

curl -s -c "$JAR" -o /dev/null -d 'email=admin@academypro.app&password=admin1234' "$BASE/login"
curl -s -b "$JAR" -o /dev/null --data-urlencode 'title=أساسيات تحليل البيانات' --data-urlencode 'title_en=Data analysis essentials' \
  --data-urlencode 'description=كورس عملي بتمارين' -d 'category_id=1&instructor_id=1&price=1400&hours=16&level=beginner&photo=/img/c-data.jpg' "$BASE/app/courses"
CO_ID="$(db "select max(id) as id from courses")"
curl -s -b "$JAR" -o /dev/null --data-urlencode 'title=مقدمة في البيانات' -d 'duration=18' "$BASE/app/course/$CO_ID/lessons"
curl -s -b "$JAR" -o /dev/null --data-urlencode 'name=ياسمين فؤاد' --data-urlencode 'name_en=Yasmin Fouad' \
  -d 'email=yasmin@academypro.app&password=yasmin12345&role=staff&phone=0100 555 4433' "$BASE/app/team"
TEAM_ID="$(db "select id from users where email='yasmin@academypro.app'")"

shot 01-landing-ar 1280 1300 "$BASE/"
shot 02-landing-en 1280 1300 "$BASE/?lang=en"
shot 03-login-ar 1280 900 "$BASE/login"
shot 04-login-en 1280 900 "$BASE/login?lang=en"
shot 05-dashboard-ar 1280 1050 "$(admin /app)"
shot 06-dashboard-en 1280 1050 "$(admin '/app?lang=en')"
shot 07-courses-ar 1280 1000 "$(admin /app/courses)"
shot 08-courses-en 1280 1000 "$(admin '/app/courses?lang=en')"
shot 09-course-form-ar 1280 1000 "$(admin /app/courses/new)"
shot 10-course-created-ar 1280 1000 "$(admin "/app/courses?q=$(q البيانات)")"
shot 11-course-page-ar 1280 1000 "$(admin /app/course/$CO_ID)"
shot 12-delete-confirm-ar 1280 760 "$(admin /app/courses/$CO_ID/delete)"
curl -s -b "$JAR" -X POST -o /dev/null "$BASE/app/courses/$CO_ID/delete"
shot 13-course-deleted-ar 1280 1000 "$(admin "/app/courses?q=$(q البيانات)")"
shot 14-team-added-ar 1280 900 "$(admin /app/team)"
curl -s -b "$JAR" -X POST -o /dev/null "$BASE/app/team/$TEAM_ID/delete"
shot 15-team-ar 1280 900 "$(admin /app/team)"
shot 16-team-en 1280 900 "$(admin '/app/team?lang=en')"
shot 17-students-ar 1280 950 "$(admin /app/students)"
shot 18-enrollments-ar 1280 950 "$(admin /app/enrollments)"
shot 19-reviews-ar 1280 900 "$(admin /app/reviews)"
shot 20-phone-teacher 900 900 "$BASE/m/teacher"
shot 21-phone-student 900 900 "$BASE/m/student"
shot 22-w390-landing 390 900 "$BASE/"
shot 23-w390-dashboard 390 900 "$(admin /app)"
shot 24-w390-table 390 900 "$(admin /app/courses)"
shot 25-w390-login 390 900 "$BASE/login"
shot 26-w768-dashboard 768 900 "$(admin /app)"
shot 27-w1920-dashboard 1920 1080 "$(admin /app)"
rm -f "$JAR"

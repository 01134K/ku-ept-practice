#!/usr/bin/env bash
# เปิดเว็บฝึกทำข้อสอบ KU-EPT
#
#   ./run.sh            โหมดปกติ (เพิ่มไฟล์ JSON แล้วรีเฟรชหน้าเว็บได้ทันที)
#   ./run.sh prod       build เป็นเว็บ static (โฟลเดอร์ out/ แบบเดียวกับที่ขึ้น Cloudflare) แล้วเปิดดู
#   PORT=4000 ./run.sh  เปลี่ยนพอร์ต (ค่าเริ่มต้น 3000)

set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-3000}"
MODE="${1:-dev}"
URL="http://localhost:$PORT"

if ! command -v npm >/dev/null 2>&1; then
  echo "ไม่พบ npm — ติดตั้ง Node.js ก่อน: https://nodejs.org" >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "▶ ติดตั้งแพ็กเกจ (ครั้งแรกครั้งเดียว)..."
  npm install
fi

# เปิดเบราว์เซอร์ให้อัตโนมัติเมื่อเซิร์ฟเวอร์พร้อม
open_browser() {
  for _ in $(seq 1 60); do
    if curl -s -o /dev/null "$URL"; then
      if command -v open >/dev/null 2>&1; then open "$URL"
      elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
      fi
      return
    fi
    sleep 1
  done
}
open_browser &

echo "▶ เปิดที่ $URL  (กด Ctrl+C เพื่อปิด)"

case "$MODE" in
  dev)
    npx next dev -p "$PORT"
    ;;
  prod)
    npm run build
    npx --yes serve@14 out -l "$PORT"
    ;;
  *)
    echo "ไม่รู้จักโหมด '$MODE' — ใช้ ./run.sh หรือ ./run.sh prod" >&2
    exit 1
    ;;
esac

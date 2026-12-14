#!/bin/sh
# 文字なしのカード面を作る（仕様書 012 §3）。仮想環境が無ければ作って依存を入れ、main.py を実行する。
# 出力は main の作業ツリーの build/card-faces/（Git 管理外）。原本は data/（読み取りのみ）。
# 仮想環境は npm run prepare:rulebook-en と共用（build/rulebook-en/venv。依存は同じ requirements.txt）。
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(git -C "$HERE" rev-parse --path-format=absolute --git-common-dir)/..
ROOT=$(cd "$ROOT" && pwd)
OUT="${IR_FACES_OUT:-$ROOT/build/card-faces}"
DATA="${IR_DATA_DIR:-$ROOT/data}"
VENV="${IR_FACES_VENV:-$ROOT/build/rulebook-en/venv}"
REQ="$HERE/../rulebook-en/requirements.txt"
mkdir -p "$OUT"
if [ ! -x "$VENV/bin/python" ]; then
  echo "仮想環境を作る: $VENV"
  python3 -m venv "$VENV"
fi
if ! cmp -s "$REQ" "$VENV/.requirements.installed"; then
  "$VENV/bin/pip" install --quiet -r "$REQ"
  cp "$REQ" "$VENV/.requirements.installed"
fi
export PYTHONDONTWRITEBYTECODE=1
exec "$VENV/bin/python" -I "$HERE/main.py" --data "$DATA" --out "$OUT" "$@"

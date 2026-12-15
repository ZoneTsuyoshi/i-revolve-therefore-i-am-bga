#!/bin/sh
# EB Garamond の woff2 を作る（仕様書 015 §5.3）。入力の ttf は main の作業ツリーの build/fonts/dl-ebgaramond/（Git 管理外）、
# 仮想環境は build/fonts/venv（fonttools・brotli。scripts/fonts/requirements.txt）。出力は src/fonts/。
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(git -C "$HERE" rev-parse --path-format=absolute --git-common-dir)/..
ROOT=$(cd "$ROOT" && pwd)
SRC="${IR_FONT_SRC:-$ROOT/build/fonts/dl-ebgaramond}"
VENV="${IR_FONT_VENV:-$ROOT/build/fonts/venv}"
REQ="$HERE/requirements.txt"
if [ ! -x "$VENV/bin/python" ]; then
  python3 -m venv "$VENV"
fi
if ! cmp -s "$REQ" "$VENV/.requirements.installed"; then
  "$VENV/bin/pip" install --quiet -r "$REQ"
  cp "$REQ" "$VENV/.requirements.installed"
fi
export PYTHONDONTWRITEBYTECODE=1
exec "$VENV/bin/python" -I "$HERE/build.py" --src "$SRC" --out "$HERE/../../src/fonts"

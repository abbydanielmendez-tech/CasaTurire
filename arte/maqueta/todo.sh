#!/bin/sh
# todo.sh <python con bpy> <carpeta de cuadros>   Las cuatro series, en dos procesos. Se puede repetir: salta los cuadros que ya existen.
cd "$(dirname "$0")"; PY="$1"; S="$2"; f(){ "$PY" rodar.py "$@" 2>&1 | grep -E "CUADRO|Error"; }
( f A 1600 900 20 "$S/a-w" 90; f D 810 1440 20 "$S/d-v" 66 ) & ( f A 810 1440 20 "$S/a-v" 90; f D 1600 900 20 "$S/d-w" 66 ) & wait

#!/bin/bash
set -eu
# El catálogo y la autenticación no dependen de la carga del grafo.
uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" &
api=$!
motor=""
parar() {
  trap - TERM INT EXIT
  kill "$api" ${motor:+"$motor"} 2>/dev/null || true
  wait || true
}
trap parar EXIT
trap 'exit 0' TERM INT
# Dar prioridad a la API al arrancar la instancia gratuita.
for i in {1..45}; do
  kill -0 "$api" || exit 1
  if (echo > /dev/tcp/127.0.0.1/"${PORT:-8000}") 2>/dev/null; then break; fi
  sleep 1
done
java -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -Xms32m -Xmx128m -Xss512k \
  -jar data/graphhopper.jar server scripts/graphhopper.yml &
motor=$!
wait -n "$api" "$motor" || true
if kill -0 "$api" 2>/dev/null; then
  motor=""
  echo 'Motor de rutas detenido. El catálogo sigue disponible.' >&2
  wait "$api"
fi

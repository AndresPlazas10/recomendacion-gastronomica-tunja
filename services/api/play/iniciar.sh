#!/bin/bash
set -eu
java -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -Xms32m -Xmx128m -Xss512k \
  -jar data/graphhopper.jar server scripts/graphhopper.yml &
motor=$!
trap 'kill "$motor" ${api:+"$api"} 2>/dev/null || true; wait || true' EXIT
trap 'exit 0' TERM INT
# No anunciar la API como disponible mientras el motor no tenga el mapa abierto.
python - <<'PY'
import time
import urllib.request

cliente = urllib.request.build_opener(urllib.request.ProxyHandler({}))
for _ in range(120):
    try:
        with cliente.open('http://127.0.0.1:8989/info', timeout=2) as respuesta:
            if respuesta.status == 200:
                break
    except OSError:
        pass
    time.sleep(1)
else:
    raise SystemExit("El motor de rutas no pudo arrancar.")
PY
uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" &
api=$!
wait -n "$api" "$motor"
exit 1

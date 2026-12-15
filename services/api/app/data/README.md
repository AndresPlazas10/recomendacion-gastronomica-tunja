# Red peatonal de Tunja

`tunja-peatonal.json.gz` contiene un recorte de OpenStreetMap en torno a Tunja.
Los nodos se guardan en microgrados y los tramos referencian sus índices.
El archivo contiene únicamente datos cartográficos. No contiene ubicaciones de usuarios.

- Fuente del recorte de Colombia: [Geofabrik](https://download.geofabrik.de/south-america/colombia.html).
- Datos © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), licenciados bajo ODbL 1.0.

Para actualizarlo, descarga el PBF de Colombia, instala `osmium` en un entorno
auxiliar y ejecuta desde la raíz del repositorio:

```sh
python services/api/scripts/recortar_red_peatonal.py colombia-latest.osm.pbf services/api/app/data/tunja-peatonal.json.gz
```

El arreglo `vias` contiene una etiqueta por tramo en el mismo orden que
`tramos`. Permite agrupar las indicaciones y mostrar nombres de vías, escaleras
y pasos peatonales. Actualiza el archivo junto con el servidor.

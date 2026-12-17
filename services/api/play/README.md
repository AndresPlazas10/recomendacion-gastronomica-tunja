# Rutas en la instancia de pruebas

La imagen utiliza services/api como contexto y play/Dockerfile como receta. El contenedor normal de la API permanece independiente. Se requiere BuildKit. El motor y su consola administrativa escuchan únicamente en la interfaz local.

La red vial de Colombia procede de [Geofabrik](https://download.geofabrik.de/south-america/colombia.html). Datos © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). El índice derivado se distribuye bajo la misma licencia. Se generó con GraphHopper 10.2, el perfil de carro y scripts/graphhopper.yml.

Para preparar play/mapa a partir del grafo creado con scripts/red_vial.sh, detener el motor y ejecutar desde services/api con una carpeta de destino nueva.

```sh
mkdir play/mapa
export COPYFILE_DISABLE=1
tar -C data -cf - grafo-carro | gzip -4 | split -b 44000000 - play/mapa/colombia.tar.gz.
(cd play/mapa && shasum -a 256 colombia.tar.gz.* > SHA256SUMS)
docker build -f play/Dockerfile -t sabores-pruebas .
```

Verificar /v1/health y probar recorridos dentro y fuera de Tunja antes de distribuir la app. Medir la memoria conjunta del motor y la API. Para revertir, seleccionar el Dockerfile original y volver a desplegar.

from math import cos, hypot, radians
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel

from app.api.v1.catalogo import Coordenadas, detalle

router = APIRouter(prefix="/v1/restaurantes", tags=["rutas"])
MAXIMO_A_LA_VIA = 500
Punto = tuple[float, float]


class SolicitudRuta(Coordenadas):
    destino_manual: Coordenadas | None = None


class Paso(BaseModel):
    indicacion: str
    via: str
    metros: int
    indice: int


class Ruta(BaseModel):
    pasos: list[Paso]
    acceso_metros: int
    salida_metros: int
    distancia_metros: int
    duracion_segundos: int
    polilinea: str


def distancia(a: Punto, b: Punto) -> float:
    # Separación local entre el GPS y su proyección en la vía vehicular.
    escala_lon = cos(radians((a[0] + b[0]) / 2))
    return 111_195 * hypot(a[0] - b[0], (a[1] - b[1]) * escala_lon)


def codificar_polilinea(puntos: list[Punto]) -> str:
    codigo = []
    previos = (0, 0)
    for punto in puntos:
        actual = tuple(round(valor * 1e5) for valor in punto)
        for actual_coord, anterior in zip(actual, previos, strict=True):
            delta = actual_coord - anterior
            valor = ~(delta << 1) if delta < 0 else delta << 1
            while valor >= 32:
                codigo.append(chr((valor & 31) + 95))
                valor >>= 5
            codigo.append(chr(valor + 63))
        previos = actual
    return "".join(codigo)


def consultar_red_vial(origen: Punto, destino: Punto) -> dict | None:
    # Solo loopback. POST evita incluir coordenadas en URL y registros de acceso.
    with httpx.Client(trust_env=False, timeout=12, follow_redirects=False) as cliente:
        respuesta = cliente.post(
            "http://127.0.0.1:8989/route",
            json={
                "points": [[lon, lat] for lat, lon in (origen, destino)],
                "profile": "car",
                "locale": "es",
                "points_encoded": False,
                "instructions": True,
                "way_point_max_distance": 4,
            },
        )
        if respuesta.status_code == 400:
            errores = respuesta.json().get("hints", [])
            if any(
                e.get("details", "").endswith(
                    (
                        "PointNotFoundException",
                        "PointOutOfBoundsException",
                        "ConnectionNotFoundException",
                    )
                )
                for e in errores
            ):
                return None
        respuesta.raise_for_status()
        return respuesta.json()["paths"][0]


def ruta_vehicular(origen: Punto, destino: Punto) -> Ruta | None:
    datos = consultar_red_vial(origen, destino)
    if datos is None:
        return None
    puntos = [(lat, lon) for lon, lat in datos["points"]["coordinates"]]
    if len(puntos) < 2:
        return None
    salida = distancia(origen, puntos[0])
    acceso = distancia(destino, puntos[-1])
    # La vía más cercana puede quedar al otro lado de una zona sin cartografía.
    if max(salida, acceso) > MAXIMO_A_LA_VIA:
        return None
    pasos = []
    acumulado = 0.0
    for tramo in datos["instructions"]:
        inicio, fin = tramo["interval"]
        if inicio == fin:
            continue
        if not 0 <= inicio < fin < len(puntos):
            raise ValueError("Intervalo fuera de la polilínea")
        previo = acumulado
        acumulado += tramo["distance"]
        pasos.append(
            Paso(
                indicacion=tramo["text"],
                via="",
                metros=round(acumulado) - round(previo),
                indice=inicio,
            )
        )
    return Ruta(
        pasos=pasos,
        salida_metros=round(salida),
        acceso_metros=round(acceso),
        distancia_metros=round(datos["distance"]),
        duracion_segundos=round(datos["time"] / 1000),
        polilinea=codificar_polilinea(puntos),
    )


@router.post("/{restaurante_id}/ruta")
def ruta_en_carro(restaurante_id: UUID, origen: SolicitudRuta, response: Response) -> Ruta:
    restaurante = detalle(restaurante_id)
    destino = restaurante.ubicacion or origen.destino_manual
    if destino is None and restaurante.referencia_ruta:
        destino = restaurante.referencia_ruta.punto
    if destino is None:
        raise HTTPException(status_code=409, detail="Destino sin ubicación confirmada")
    response.headers["Cache-Control"] = "no-store"
    inicio = (origen.latitud, origen.longitud)
    fin = (destino.latitud, destino.longitud)
    try:
        ruta = ruta_vehicular(inicio, fin)
    except (OSError, httpx.HTTPError, KeyError, ValueError, IndexError, TypeError) as exc:
        raise HTTPException(
            status_code=503, detail="El servicio de rutas no está disponible"
        ) from exc
    if ruta is None:
        raise HTTPException(
            status_code=404, detail="No se encontró una ruta en carro entre los puntos"
        )
    return ruta

"""Cruces inequívocos de Tunja para fichas sin una referencia revisada."""

import gzip
import json
import re
from collections import defaultdict
from functools import cache
from pathlib import Path

RED = Path(__file__).parent / "data" / "tunja-peatonal.json.gz"
TIPOS = {
    "cra": "Carrera",
    "carrera": "Carrera",
    "cl": "Calle",
    "calle": "Calle",
    "dg": "Diagonal",
    "diag": "Diagonal",
    "diagonal": "Diagonal",
    "tv": "Transversal",
    "transversal": "Transversal",
}
CRUZAN = {
    "Carrera": "Calle",
    "Calle": "Carrera",
    "Transversal": "Diagonal",
    "Diagonal": "Transversal",
}
NUMERO = r"([0-9]{1,2}[a-z]?(?: este| sur)?)"
DIRECCION = re.compile(
    r"("
    + "|".join(TIPOS)
    + r")\.?\s*"
    + NUMERO
    + r"\s*(?:#|no\.?|n°|nº)\s*"
    + NUMERO
    + r"\s*-\s*\d{1,3}(?:,? local \d+)?"
)


def vias(direccion: str) -> tuple[str, str] | None:
    texto = " ".join(direccion.lower().split())
    m = DIRECCION.fullmatch(texto)
    if not m:
        return None
    tipo, numero, transversal = m.groups()
    primera = TIPOS[tipo]
    return f"{primera} {numero.title()}", f"{CRUZAN[primera]} {transversal.title()}"


@cache
def indice() -> dict[tuple[str, str], set[tuple[int, int]]]:
    with gzip.open(RED, "rt", encoding="utf-8") as f:
        red = json.load(f)
    calles = defaultdict(set)
    for tramo, nombre in zip(red["tramos"], red["vias"], strict=True):
        if nombre:
            for nodo in tramo:
                calles[nodo].add(nombre)
    cruces = defaultdict(set)
    for nodo, nombres in calles.items():
        lat, lon = red["nodos"][nodo]
        if not (5_499_000 <= lat <= 5_590_000 and -73_390_000 <= lon <= -73_318_000):
            continue
        for a in nombres:
            for b in nombres - {a}:
                cruces[a, b].add((lat, lon))
    return dict(cruces)


def buscar_cruce(direccion: str | None) -> dict | None:
    if not direccion or not (par := vias(direccion)):
        return None
    candidatos = indice().get(par)
    if not candidatos or len(candidatos) != 1:
        return None
    ((lat, lon),) = candidatos
    return {
        "direccion": direccion,
        "tipo": "cruce",
        "nombre": f"{par[0]} con {par[1].lower()}",
        "punto": {"latitud": lat / 1e6, "longitud": lon / 1e6},
        "fuente": "osm/tunja-peatonal",
    }

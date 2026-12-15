"""Similitud de nombres en las cartas elegibles, sin datos personales."""

import re
from collections import Counter
from math import fsum, log, sqrt

from app.api.v1.catalogo import Plato, normalizar

# No quitar "sin" ni deducir ingredientes a partir del nombre.
CONECTORES = {"de", "del", "el", "la", "los", "las", "y", "con", "al", "a", "en"}
PLURALES = {
    palabra + "s": palabra
    for palabra in (
        "hamburguesa",
        "pizza",
        "ensalada",
        "perro",
        "caliente",
        "taco",
        "burrito",
        "sopa",
        "caldo",
        "empanada",
        "arepa",
        "alita",
        "papa",
        "costilla",
        "pollo",
        "pasta",
        "rollo",
        "combo",
        "postre",
        "helado",
        "jugo",
        "quesadilla",
        "panqueque",
        "crepe",
        "bowl",
        "waffle",
        "huevo",
    )
}
PLURALES.update({"patacones": "patacon", "champinones": "champinon", "sandwiches": "sandwich"})


def terminos(texto: str) -> tuple[str, ...]:
    return tuple(
        PLURALES.get(p, p) for p in re.findall(r"[^\W_]+", normalizar(texto)) if p not in CONECTORES
    )


# Una preparación que usa el plato como relleno no equivale al plato pedido.
ENVOLTURAS = {
    "empanada", "croqueta", "croquetas", "pastel", "pasteles", "pizza",
    "adicional", "salsa", "ramen", "arepa", "sandwich", "burrito", "taco",
}
PRINCIPALES = {"arroz", "ajiaco", "sancocho", "mondongo", "bandeja", "churrasco",
               "lomo", "trucha", "costilla", "pasta", "lasaña", "lasana", "caldo"}


def coincide(consulta: tuple[str, ...], nombre: str) -> bool:
    carta = terminos(nombre)
    if consulta and consulta[0] in PRINCIPALES and consulta[0] in carta:
        prefijo = carta[:carta.index(consulta[0])]
        if consulta[0] == "costilla" and any(t in {"sopa", "caldo", "consome"} for t in prefijo):
            return False
        if any(t in ENVOLTURAS or t == "sabor" for t in prefijo):
            return False
    # No confundir «café sin azúcar» con «café con azúcar sin leche».
    if "sin" in consulta or "sin" in carta:
        return any(carta[i : i + len(consulta)] == consulta for i in range(len(carta)))
    return set(consulta).issubset(carta)


class SimilitudPlatos:
    """TF-IDF binario y coseno. Solo ordena alternativas, nunca acredita coincidencias."""

    def __init__(self, consulta: tuple[str, ...], platos: list[Plato]):
        self.principal = consulta[0]
        self.consulta = set(consulta)
        self.documentos = {p.nombre: set(terminos(p.nombre)) for p in platos}
        frecuencias = Counter(t for p in platos for t in self.documentos[p.nombre])
        self.pesos = {
            t: (1 + log((1 + len(platos)) / (1 + frecuencias[t]))) ** 2
            for t in frecuencias.keys() | self.consulta
        }
        self.norma = self.masa(self.consulta)

    def masa(self, palabras: set[str]) -> float:
        return fsum(self.pesos[t] for t in palabras)

    def puntaje(self, plato: Plato) -> float:
        palabras = self.documentos[plato.nombre]
        comunes = palabras & self.consulta
        if self.principal not in comunes or 2 * len(comunes) < len(self.consulta):
            return 0
        return self.masa(comunes) / sqrt(self.norma * self.masa(palabras))

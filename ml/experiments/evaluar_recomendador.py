import argparse
from dataclasses import dataclass
from hashlib import sha256
from math import log2
from pathlib import Path
from statistics import fmean
from typing import Literal
from uuid import NAMESPACE_URL, uuid5

from pydantic import BaseModel, Field

from app.api.v1.catalogo import Categoria, Plato, Restaurante, normalizar
from app.api.v1.recomendaciones import (
    LIMITE_RECOMENDACIONES,
    Preferencias,
    ordenar_recomendaciones,
)

DATOS = Path(__file__).with_name("catalogo_sintetico_v1.json")
REGLAS = "Por reglas"
ALFABETICA = "Alfabética"
POR_PLATO = "Por plato"


class PlatoSintetico(BaseModel):
    nombre: str
    precio: float | None = Field(ge=0)
    disponible: bool = True


class RestauranteSintetico(BaseModel):
    id: str
    nombre: str
    categoria: str
    estado: Literal["activo", "pendiente", "suspendido"] = "activo"
    platos: list[PlatoSintetico]


class Caso(BaseModel):
    id: str
    descripcion: str
    preferencias: Preferencias
    relevantes: list[str]


class Experimento(BaseModel):
    version: str
    categorias: dict[str, str]
    restaurantes: list[RestauranteSintetico]
    casos: list[Caso]


class CasosPorPlato(BaseModel):
    regresion: dict[str, str]
    reservados: list[Caso]


@dataclass(frozen=True)
class Metricas:
    precision: float
    recall: float
    ndcg: float


@dataclass(frozen=True)
class Resultado:
    caso: Caso
    listas: dict[str, list[str]]
    metricas: dict[str, Metricas | None]


def candidatos(experimento: Experimento, preferencias: Preferencias) -> dict[str, Restaurante]:
    """Reproduce la selección pública de PostgREST con los registros sintéticos."""
    seleccionados = {}
    for registro in experimento.restaurantes:
        if registro.estado != "activo":
            continue
        if preferencias.categoria and registro.categoria != preferencias.categoria:
            continue
        restaurante_id = uuid5(NAMESPACE_URL, f"tunja:sintetico:{registro.id}")
        platos = [
            Plato(
                id=uuid5(restaurante_id, str(indice)),
                nombre=plato.nombre,
                descripcion=None,
                precio=plato.precio,
            )
            for indice, plato in enumerate(registro.platos)
            if plato.disponible
            and (
                preferencias.presupuesto is None
                or (plato.precio is not None and plato.precio <= preferencias.presupuesto)
            )
        ]
        if preferencias.presupuesto is not None and not platos:
            continue
        seleccionados[registro.id] = Restaurante(
            id=restaurante_id,
            nombre=registro.nombre,
            categorias=Categoria(
                slug=registro.categoria, nombre=experimento.categorias[registro.categoria]
            ),
            descripcion=None,
            direccion=None,
            platos=platos,
            horarios=[],
        )
    return seleccionados


def calcular_metricas(lista: list[str], relevantes: set[str], k: int) -> Metricas | None:
    if not relevantes:
        return None
    posiciones = [i for i, item in enumerate(lista[:k], start=1) if item in relevantes]
    dcg = sum(1 / log2(i + 1) for i in posiciones)
    ideal = sum(1 / log2(i + 1) for i in range(1, min(k, len(relevantes)) + 1))
    aciertos = len(posiciones)
    return Metricas(aciertos / k, aciertos / len(relevantes), dcg / ideal)


def evaluar(experimento: Experimento, k: int, comparar_plato: bool = False) -> list[Resultado]:
    if not 1 <= k <= LIMITE_RECOMENDACIONES:
        raise ValueError(f"K debe estar entre 1 y {LIMITE_RECOMENDACIONES}")
    ids = [r.id for r in experimento.restaurantes]
    casos = [c.id for c in experimento.casos]
    if len(ids) != len(set(ids)) or len(casos) != len(set(casos)):
        raise ValueError("El catálogo y los casos deben tener identificadores únicos")
    if any(r.categoria not in experimento.categorias for r in experimento.restaurantes):
        raise ValueError("Todos los restaurantes deben tener una categoría declarada")
    if not any(r.estado == "activo" for r in experimento.restaurantes) or not casos:
        raise ValueError("El experimento necesita restaurantes activos y al menos un caso")

    resultados = []
    for caso in experimento.casos:
        conjunto = candidatos(experimento, caso.preferencias)
        relevantes = set(caso.relevantes)
        if not relevantes.issubset(conjunto):
            raise ValueError(f"El caso {caso.id} etiqueta un restaurante fuera de sus candidatos")

        ids_por_uuid = {
            restaurante.id: identificador for identificador, restaurante in conjunto.items()
        }
        base = caso.preferencias.model_copy(update={"plato": ""})
        ordenadas = ordenar_recomendaciones(list(conjunto.values()), base)
        alfabeto = sorted(
            conjunto, key=lambda id_: (normalizar(conjunto[id_].nombre), conjunto[id_].id)
        )
        listas = {
            REGLAS: [ids_por_uuid[r.restaurante.id] for r in ordenadas[:k]],
            ALFABETICA: alfabeto[:k],
        }
        if comparar_plato:
            por_plato = ordenar_recomendaciones(list(conjunto.values()), caso.preferencias)
            listas[POR_PLATO] = [ids_por_uuid[r.restaurante.id] for r in por_plato[:k]]
        resultados.append(
            Resultado(
                caso,
                listas,
                {
                    nombre: calcular_metricas(lista, relevantes, k)
                    for nombre, lista in listas.items()
                },
            )
        )
    return resultados


def formatear_metricas(metricas: Metricas | None) -> str:
    if metricas is None:
        return "— | — | —"
    return f"{metricas.precision:.3f} | {metricas.recall:.3f} | {metricas.ndcg:.3f}"


def formatear_lista(ids: list[str]) -> str:
    return ", ".join(f"`{id_}`" for id_ in ids) if ids else "Vacío"


def informe(
    experimento: Experimento,
    k: int,
    huella: str,
    *,
    comparar_plato: bool = False,
    titulo: str = "Evaluación offline del recomendador",
) -> str:
    resultados = evaluar(experimento, k, comparar_plato)
    metodos = tuple(resultados[0].listas)
    activos = sum(r.estado == "activo" for r in experimento.restaurantes)
    con_relevantes = sum(bool(r.caso.relevantes) for r in resultados)
    sin_relevantes = len(resultados) - con_relevantes
    lineas = [
        f"# {titulo}",
        "",
        f"Catálogo `{experimento.version}`, {activos} restaurantes activos, "
        f"{len(resultados)} casos y K = {k}.",
        f"Huella SHA-256 del catálogo y los casos `{huella}`.",
        "",
        f"{'Los tres métodos' if comparar_plato else 'Ambos métodos'} reciben los mismos "
        "restaurantes activos que cumplen la categoría y el tope. "
        "El método por reglas usa el orden de la API. La referencia ordena por nombre normalizado.",
        "",
        "Las etiquetas son juicios definidos manualmente para estos casos sintéticos. "
        "El informe describe su comportamiento y sirve para detectar regresiones.",
        "",
        "## Resultados agregados",
        "",
        f"Promedios sobre {con_relevantes} casos con al menos un restaurante relevante. "
        f"Las {sin_relevantes} consultas sin relevantes se revisan en la columna Vacíos correctos.",
        "",
        f"| Método | Precision@{k} | Recall@{k} | NDCG@{k} | Cobertura@{k} | Vacíos correctos |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for nombre in metodos:
        metricas = [m for r in resultados if (m := r.metricas[nombre]) is not None]
        media = (
            Metricas(
                fmean(m.precision for m in metricas),
                fmean(m.recall for m in metricas),
                fmean(m.ndcg for m in metricas),
            )
            if metricas
            else None
        )
        distintos = {item for r in resultados for item in r.listas[nombre]}
        vacios = sum(not r.listas[nombre] for r in resultados if not r.caso.relevantes)
        lineas.append(
            f"| {nombre} | {formatear_metricas(media)} | {len(distintos)}/{activos} "
            f"({len(distintos) / activos:.1%}) | {vacios}/{sin_relevantes} |"
        )

    lineas.extend(
        [
            "",
            "## Casos",
            "",
            "| Caso | "
            + ("Plato buscado | " if comparar_plato else "")
            + "Relevantes | "
            + " | ".join(metodos)
            + " |",
            "|" + " --- |" * (2 + len(metodos) + int(comparar_plato)),
        ]
    )
    for r in resultados:
        texto_plato = f"{r.caso.preferencias.plato or '—'} | " if comparar_plato else ""
        lineas.append(
            f"| **{r.caso.id}**. {r.caso.descripcion} | {texto_plato}"
            f"{formatear_lista(r.caso.relevantes)} "
            f"| {' | '.join(formatear_lista(r.listas[nombre]) for nombre in metodos)} |"
        )
    lineas.extend(
        [
            "",
            "## Métricas por caso",
            "",
            f"| Caso | Método | Precision@{k} | Recall@{k} | NDCG@{k} |",
            "| --- | --- | ---: | ---: | ---: |",
        ]
    )
    for r in resultados:
        for nombre in metodos:
            lineas.append(f"| {r.caso.id} | {nombre} | {formatear_metricas(r.metricas[nombre])} |")
    return "\n".join(lineas) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description="Evalúa el recomendador con datos sintéticos.")
    parser.add_argument("--k", type=int, choices=range(1, LIMITE_RECOMENDACIONES + 1), default=3)
    parser.add_argument("--datos", type=Path, default=DATOS)
    parser.add_argument(
        "--casos-plato", type=Path, help="Casos de evaluación para la búsqueda por plato"
    )
    parser.add_argument("--salida", type=Path, help="Ruta del informe Markdown")
    args = parser.parse_args()

    datos = args.datos.read_bytes()
    experimento = Experimento.model_validate_json(datos)
    if args.casos_plato:
        seleccion = args.casos_plato.read_bytes()
        reporte = informe_por_plato(
            experimento,
            CasosPorPlato.model_validate_json(seleccion),
            args.k,
            sha256(datos + b"\n" + seleccion).hexdigest(),
        )
    else:
        reporte = informe(experimento, args.k, sha256(datos).hexdigest())
    if args.salida is None:
        print(reporte, end="")
    else:
        args.salida.write_text(reporte, encoding="utf-8", newline="\n")


def informe_por_plato(
    experimento: Experimento, seleccion: CasosPorPlato, k: int, huella: str
) -> str:
    ids_regresion = {caso.id for caso in experimento.casos}
    ids_reservados = {caso.id for caso in seleccion.reservados}
    if ids_regresion & ids_reservados or not set(seleccion.regresion) <= ids_regresion:
        raise ValueError("Los casos de regresión y reservados deben estar separados")
    casos = [
        caso.model_copy(
            update={
                "preferencias": Preferencias.model_validate(
                    {
                        **caso.preferencias.model_dump(),
                        "plato": seleccion.regresion.get(caso.id, ""),
                    }
                ),
            }
        )
        for caso in experimento.casos
    ]
    regresion = experimento.model_copy(update={"casos": casos})
    reservados = experimento.model_copy(update={"casos": seleccion.reservados})
    encabezado = (
        "«Por reglas» usa el orden por precio de v1 sin el texto del plato. "
        "«Por plato» añade la coincidencia del plato escrito. "
        "Los casos reservados se reportan aparte y usan el mismo catálogo sintético.\n\n"
    )
    return encabezado + "\n".join(
        informe(grupo, k, huella, comparar_plato=True, titulo=titulo)
        for grupo, titulo in ((regresion, "Casos de regresión"), (reservados, "Casos reservados"))
    )


if __name__ == "__main__":
    main()

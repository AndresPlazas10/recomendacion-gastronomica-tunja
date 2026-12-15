from math import inf
from typing import Annotated, Literal, Self

from fastapi import APIRouter
from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.api.v1.catalogo import Plato, Restaurante, listar_restaurantes, normalizar
from app.similitud_platos import SimilitudPlatos, coincide, terminos

router = APIRouter(prefix="/v1", tags=["recomendaciones"])
LIMITE_RECOMENDACIONES = 10


class Preferencias(BaseModel):
    categoria: str = Field(default="", max_length=80, pattern=r"^[a-z0-9-]*$")
    categorias_extra: list[
        Annotated[str, StringConstraints(max_length=80, pattern=r"^[a-z0-9-]+$")]
    ] = Field(default_factory=list, max_length=30)
    prioridad: Literal["precio", "variedad", "cercania", "calidad"] | None = None
    presupuesto: int | None = Field(default=None, ge=0, le=99_999_999)
    plato: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ""

    @model_validator(mode="after")
    def requiere_preferencia(self) -> Self:
        if self.plato and not set(terminos(self.plato)) - {"sin"}:
            raise ValueError("Escribe el nombre de un plato")
        if self.categorias_extra and not self.categoria:
            raise ValueError("Falta la categoría principal")
        if (
            not self.categoria
            and self.presupuesto is None
            and not self.plato
            and self.prioridad in (None, "calidad")
        ):
            raise ValueError("Elige una categoría, un presupuesto o un plato")
        return self


class PlatoDentroDelTope(BaseModel):
    nombre: str
    precio: float


class Recomendacion(BaseModel):
    restaurante: Restaurante
    categoria_elegida: str | None
    plato_en_presupuesto: PlatoDentroDelTope | None
    plato_coincidente: Plato | None
    plato_similar: Plato | None = None


def plato_economico(restaurante: Restaurante) -> PlatoDentroDelTope | None:
    return min(
        (
            PlatoDentroDelTope(nombre=plato.nombre, precio=plato.precio)
            for plato in restaurante.platos
            if plato.precio is not None
        ),
        key=lambda plato: (plato.precio, normalizar(plato.nombre), plato.nombre),
        default=None,
    )


def ordenar_recomendaciones(
    candidatos: list[Restaurante], preferencias: Preferencias
) -> list[Recomendacion]:
    consulta = terminos(preferencias.plato)
    palabras = set(consulta)
    solo_plato = bool(palabras) and not preferencias.categoria and preferencias.presupuesto is None
    elegidas = {preferencias.categoria, *preferencias.categorias_extra}
    elegibles = []
    for restaurante in candidatos:
        if preferencias.categoria and (
            not restaurante.categorias or restaurante.categorias.slug not in elegidas
        ):
            continue
        # La consulta pública ya filtra. Aplicar también al evaluar cartas sin filtrar.
        tope = preferencias.presupuesto
        if tope is not None:
            carta = [p for p in restaurante.platos if p.precio is not None and p.precio <= tope]
            restaurante = restaurante.model_copy(update={"platos": carta})
        if restaurante.platos:
            elegibles.append(restaurante)

    modelo = None
    if (
        not solo_plato
        and len(palabras) >= 2
        and "sin" not in palabras
        and preferencias.prioridad not in ("precio", "cercania")
    ):
        modelo = SimilitudPlatos(consulta, [p for r in elegibles for p in r.platos])

    ordenados = []
    for restaurante in elegibles:
        plato = plato_economico(restaurante)
        coincidencia = min(
            (
                item
                for item in restaurante.platos
                if palabras and coincide(consulta, item.nombre)
            ),
            key=lambda item: (
                item.precio if item.precio is not None else inf,
                normalizar(item.nombre),
                item.id,
            ),
            default=None,
        )
        if (solo_plato or "sin" in palabras) and coincidencia is None:
            continue
        similar = None
        afinidad = 0.0
        if not coincidencia and modelo:
            for item in restaurante.platos:
                puntaje = modelo.puntaje(item)
                if puntaje > afinidad:
                    similar, afinidad = item, puntaje
        destacado = coincidencia or similar
        if destacado and destacado.precio is not None:
            plato = PlatoDentroDelTope(nombre=destacado.nombre, precio=destacado.precio)
        categoria = restaurante.categorias
        evidencia = Recomendacion(
            restaurante=restaurante,
            categoria_elegida=categoria.nombre if preferencias.categoria and categoria else None,
            plato_en_presupuesto=plato if preferencias.presupuesto is not None else None,
            plato_coincidente=coincidencia,
            plato_similar=similar,
        )
        precio = coincidencia.precio if coincidencia else plato.precio if plato else None
        orden = (
            coincidencia is None,
            -afinidad,
            precio if precio is not None else inf,
            normalizar(restaurante.nombre),
            restaurante.id,
        )
        ordenados.append((orden, evidencia))

    ordenados.sort(key=lambda entrada: entrada[0])
    resultados = [evidencia for _, evidencia in ordenados]
    if preferencias.prioridad == "variedad":
        # Intercala cocinas, sin relegar coincidencias directas del plato.
        conteos: dict[tuple[bool, str | None], int] = {}

        def turno(item: Recomendacion) -> tuple[bool, int]:
            categoria = item.restaurante.categorias
            clave = (item.plato_coincidente is None, categoria.slug if categoria else None)
            conteos[clave] = conteos.get(clave, 0) + 1
            return clave[0], conteos[clave]

        resultados.sort(key=turno)
    # La distancia se calcula en el teléfono sin compartir el GPS.
    if preferencias.prioridad == "cercania":
        return resultados
    return resultados[:LIMITE_RECOMENDACIONES]


@router.post("/recomendaciones")
def recomendar(preferencias: Preferencias) -> list[Recomendacion]:
    candidatos = listar_restaurantes(
        categoria="" if preferencias.categorias_extra else preferencias.categoria,
        presupuesto=preferencias.presupuesto,
    )
    return ordenar_recomendaciones(candidatos, preferencias)

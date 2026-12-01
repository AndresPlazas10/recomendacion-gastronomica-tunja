import re
from math import inf
from typing import Annotated, Self

from fastapi import APIRouter
from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.api.v1.catalogo import Plato, Restaurante, listar_restaurantes, normalizar

router = APIRouter(prefix="/v1", tags=["recomendaciones"])
LIMITE_RECOMENDACIONES = 10


def palabras_plato(texto: str) -> set[str]:
    return set(re.findall(r"[^\W_]+", normalizar(texto)))


class Preferencias(BaseModel):
    categoria: str = Field(default="", max_length=80, pattern=r"^[a-z0-9-]*$")
    presupuesto: int | None = Field(default=None, ge=0, le=99_999_999)
    plato: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ""

    @model_validator(mode="after")
    def requiere_preferencia(self) -> Self:
        if self.plato and not palabras_plato(self.plato):
            raise ValueError("Escribe el nombre de un plato")
        if not self.categoria and self.presupuesto is None and not self.plato:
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
    palabras = palabras_plato(preferencias.plato)
    solo_plato = bool(palabras) and not preferencias.categoria and preferencias.presupuesto is None
    ordenados = []
    for restaurante in candidatos:
        plato = plato_economico(restaurante)
        coincidencia = min(
            (
                item
                for item in restaurante.platos
                if palabras and palabras.issubset(palabras_plato(item.nombre))
            ),
            key=lambda item: (
                item.precio if item.precio is not None else inf,
                normalizar(item.nombre),
                item.id,
            ),
            default=None,
        )
        if solo_plato and coincidencia is None:
            continue
        if coincidencia and coincidencia.precio is not None:
            plato = PlatoDentroDelTope(nombre=coincidencia.nombre, precio=coincidencia.precio)
        categoria = restaurante.categorias
        evidencia = Recomendacion(
            restaurante=restaurante,
            categoria_elegida=categoria.nombre if preferencias.categoria and categoria else None,
            plato_en_presupuesto=plato if preferencias.presupuesto is not None else None,
            plato_coincidente=coincidencia,
        )
        precio = coincidencia.precio if coincidencia else plato.precio if plato else None
        orden = (
            coincidencia is None,
            precio if precio is not None else inf,
            normalizar(restaurante.nombre),
            restaurante.id,
        )
        ordenados.append((orden, evidencia))

    ordenados.sort(key=lambda entrada: entrada[0])
    return [evidencia for _, evidencia in ordenados[:LIMITE_RECOMENDACIONES]]


@router.post("/recomendaciones")
def recomendar(preferencias: Preferencias) -> list[Recomendacion]:
    candidatos = listar_restaurantes(
        categoria=preferencias.categoria, presupuesto=preferencias.presupuesto
    )
    return ordenar_recomendaciones(candidatos, preferencias)

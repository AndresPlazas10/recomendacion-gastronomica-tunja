import json
import logging
import struct
import unicodedata
from datetime import date
from typing import Annotated, Literal
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, TypeAdapter, field_validator, model_validator

from app.core.config import settings
from app.geocodificacion import buscar_cruce

router = APIRouter(prefix="/v1", tags=["catálogo"])
logger = logging.getLogger(__name__)
LOTE = 100
SELECCION = (
    "id,nombre,descripcion,direccion,ubicacion,referencia_ruta,"
    "menu_fuente_url,menu_consultado_en,{categoria}(nombre,slug),"
    "{platos}(id,nombre,descripcion,precio),horarios(id,dia_semana,abre,cierra,cerrado)"
)


class Categoria(BaseModel):
    nombre: str
    slug: str


class Plato(BaseModel):
    id: UUID
    nombre: str
    descripcion: str | None
    precio: float | None


class Horario(BaseModel):
    id: UUID
    dia_semana: int
    abre: str | None
    cierra: str | None
    cerrado: bool


class Coordenadas(BaseModel):
    latitud: float = Field(ge=-90, le=90)
    longitud: float = Field(ge=-180, le=180)


class ReferenciaRuta(BaseModel):
    tipo: Literal["cruce", "complejo", "sector"]
    nombre: str
    punto: Coordenadas
    fuente: str
    direccion: str | None


class Restaurante(BaseModel):
    id: UUID
    nombre: str
    descripcion: str | None
    direccion: str | None
    categorias: Categoria | None
    platos: list[Plato]
    horarios: list[Horario]
    menu_fuente_url: str | None = None
    menu_consultado_en: date | None = None
    ubicacion: Coordenadas | None = None

    referencia_ruta: ReferenciaRuta | None = None

    @model_validator(mode="after")
    def elegir_referencia(self):
        ref = self.referencia_ruta
        if ref and ref.direccion != self.direccion:
            self.referencia_ruta = None
        if self.ubicacion:
            # El piloto antiguo guardó el centro comercial como ubicación de Aminta.
            if ref and ref.fuente == "node/5256279622" and ref.punto == self.ubicacion:
                self.ubicacion = None
            else:
                self.referencia_ruta = None
                return self
        if not self.referencia_ruta and (dato := buscar_cruce(self.direccion)):
            self.referencia_ruta = ReferenciaRuta.model_validate(dato)
        return self

    @field_validator("ubicacion", mode="before")
    @classmethod
    def leer_ubicacion(cls, valor: object) -> object:
        if not isinstance(valor, str):
            return valor

        # PostgREST entrega geography(Point, 4326) en EWKB hexadecimal.
        datos = bytes.fromhex(valor)
        if len(datos) != 25 or datos[0] not in (0, 1):
            raise ValueError("Ubicación del restaurante inválida")
        orden = "<" if datos[0] == 1 else ">"
        tipo, srid, longitud, latitud = struct.unpack_from(f"{orden}IIdd", datos, offset=1)
        if tipo != 0x20000001 or srid != 4326:
            raise ValueError("Ubicación del restaurante inválida")
        return {"latitud": latitud, "longitud": longitud}


def consultar[T](tabla: str, parametros: dict[str, str], modelo: TypeAdapter[list[T]]) -> list[T]:
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(status_code=503, detail="Catálogo sin configurar")
    url = f"{settings.supabase_url.rstrip('/')}/rest/v1/{tabla}?{urlencode(parametros)}"
    try:
        solicitud = Request(url, headers={"apikey": settings.supabase_anon_key})
        with urlopen(solicitud, timeout=5) as respuesta:
            return modelo.validate_python(json.load(respuesta))
    except (OSError, ValueError) as exc:
        logger.warning("No se pudo leer la tabla %s del catálogo (%s)", tabla, type(exc).__name__)
        raise HTTPException(status_code=503, detail="Catálogo temporalmente no disponible") from exc


def parametros_restaurantes(categoria: str = "", presupuesto: int | None = None) -> dict[str, str]:
    parametros = {
        "select": SELECCION.format(
            categoria="categorias!inner" if categoria else "categorias",
            platos="platos!inner" if presupuesto is not None else "platos",
        ),
        "estado": "eq.activo",
        "platos.disponible": "eq.true",
        "platos.order": "nombre.asc,id.asc",
        "horarios.order": "dia_semana.asc,id.asc",
        "order": "nombre.asc,id.asc",
    }
    if categoria:
        parametros["categorias.slug"] = f"eq.{categoria}"
    if presupuesto is not None:
        parametros["platos.precio"] = f"lte.{presupuesto}"
    return parametros


def normalizar(texto: str) -> str:
    descompuesto = unicodedata.normalize("NFD", texto.casefold())
    return "".join(letra for letra in descompuesto if not unicodedata.combining(letra))


@router.get("/categorias")
def categorias() -> list[Categoria]:
    return consultar(
        "categorias", {"select": "nombre,slug", "order": "nombre.asc"}, TypeAdapter(list[Categoria])
    )


@router.get("/restaurantes")
def restaurantes(
    q: Annotated[str, Query(max_length=100)] = "",
    categoria: Annotated[str, Query(max_length=80, pattern=r"^[a-z0-9-]*$")] = "",
    presupuesto: Annotated[int | None, Query(ge=0, le=99_999_999)] = None,
) -> list[Restaurante]:
    return listar_restaurantes(q, categoria, presupuesto)


def listar_restaurantes(
    q: str = "", categoria: str = "", presupuesto: int | None = None
) -> list[Restaurante]:
    terminos = normalizar(q).split()
    modelo = TypeAdapter(list[Restaurante])
    parametros = parametros_restaurantes(categoria, presupuesto)
    resultados: list[Restaurante] = []
    offset = 0
    while True:
        lote = consultar(
            "restaurantes", {**parametros, "limit": str(LOTE), "offset": str(offset)}, modelo
        )
        for restaurante in lote:
            if not terminos:
                resultados.append(restaurante)
                continue
            texto = normalizar(
                " ".join([restaurante.nombre, *(plato.nombre for plato in restaurante.platos)])
            )
            if all(termino in texto for termino in terminos):
                resultados.append(restaurante)
        if len(lote) < LOTE:
            return resultados
        offset += len(lote)


@router.get("/restaurantes/{restaurante_id}")
def detalle(restaurante_id: UUID) -> Restaurante:
    parametros = {**parametros_restaurantes(), "id": f"eq.{restaurante_id}", "limit": "1"}
    resultados = consultar("restaurantes", parametros, TypeAdapter(list[Restaurante]))
    if not resultados:
        raise HTTPException(status_code=404, detail="Restaurante no encontrado")
    return resultados[0]

from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.api.v1 import recomendaciones
from app.api.v1.catalogo import Categoria, Plato, Restaurante
from app.main import app

client = TestClient(app)


def restaurante(indice: int, nombre: str, precio: float | None) -> Restaurante:
    return Restaurante(
        id=UUID(int=indice),
        nombre=nombre,
        descripcion=None,
        direccion=None,
        categorias=Categoria(nombre="Saludable", slug="saludable"),
        platos=[
            Plato(id=UUID(int=indice), nombre="Café de origen", descripcion=None, precio=precio)
        ],
        horarios=[],
    )


def test_explica_categoria_y_plato_dentro_del_tope(monkeypatch: pytest.MonkeyPatch) -> None:
    def listar(*, categoria, presupuesto):
        assert categoria == "saludable"
        assert presupuesto == 20000
        return [restaurante(1, "Verde Café", 6000)]

    monkeypatch.setattr(recomendaciones, "listar_restaurantes", listar)
    respuesta = client.post(
        "/v1/recomendaciones", json={"categoria": "saludable", "presupuesto": 20000}
    )
    assert respuesta.status_code == 200
    resultado = respuesta.json()[0]
    assert resultado["restaurante"]["nombre"] == "Verde Café"
    assert resultado["categoria_elegida"] == "Saludable"
    assert resultado["plato_en_presupuesto"] == {"nombre": "Café de origen", "precio": 6000}


def test_ordena_por_precio_y_nombre_sin_atribuir_un_tope(monkeypatch: pytest.MonkeyPatch) -> None:
    candidatos = [
        restaurante(1, "Zeta", 5000),
        restaurante(2, "Sin precio", None),
        restaurante(3, "Caro", 25000),
        restaurante(4, "Álamo", 5000),
    ]
    monkeypatch.setattr(recomendaciones, "listar_restaurantes", lambda **kwargs: candidatos)
    respuesta = client.post("/v1/recomendaciones", json={"categoria": "saludable"})
    assert respuesta.status_code == 200
    resultados = respuesta.json()
    assert [item["restaurante"]["nombre"] for item in resultados] == [
        "Álamo",
        "Zeta",
        "Caro",
        "Sin precio",
    ]
    assert all(item["plato_en_presupuesto"] is None for item in resultados)


def test_tope_sin_categoria_no_atribuye_una_categoria(monkeypatch: pytest.MonkeyPatch) -> None:
    candidatos = [restaurante(1, "En el tope", 20000)]
    monkeypatch.setattr(recomendaciones, "listar_restaurantes", lambda **kwargs: candidatos)
    respuesta = client.post("/v1/recomendaciones", json={"presupuesto": 20000})
    assert respuesta.status_code == 200
    assert respuesta.json()[0]["categoria_elegida"] is None
    assert respuesta.json()[0]["plato_en_presupuesto"]["precio"] == 20000


def test_lista_vacia_si_no_hay_compatibles(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(recomendaciones, "listar_restaurantes", lambda **kwargs: [])
    respuesta = client.post("/v1/recomendaciones", json={"presupuesto": 0})
    assert respuesta.status_code == 200
    assert respuesta.json() == []


def test_prioriza_el_plato_coincidente_y_ordena_por_su_precio(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    cafe = restaurante(1, "Café", 6000)
    caro = restaurante(2, "Caldo de la casa", 3000)
    caro.platos.append(
        Plato(id=UUID(int=4), nombre="Sopa de verduras", descripcion=None, precio=19000)
    )
    barato = restaurante(3, "Sopas del barrio", 8000)
    barato.platos.append(
        Plato(
            id=UUID(int=5), nombre="Sopa de lentejas con verduras", descripcion=None, precio=12000
        )
    )

    def listar(*, categoria, presupuesto):
        assert categoria == "saludable" and presupuesto == 20000
        return [cafe, caro, barato]

    monkeypatch.setattr(recomendaciones, "listar_restaurantes", listar)
    respuesta = client.post(
        "/v1/recomendaciones",
        json={
            "categoria": "saludable",
            "presupuesto": 20000,
            "plato": "SÓPA verduras",
        },
    )
    assert respuesta.status_code == 200
    resultados = respuesta.json()
    assert [item["restaurante"]["nombre"] for item in resultados] == [
        "Sopas del barrio",
        "Caldo de la casa",
        "Café",
    ]
    assert resultados[0]["plato_coincidente"]["nombre"] == "Sopa de lentejas con verduras"
    assert resultados[0]["plato_en_presupuesto"]["precio"] == 12000
    assert resultados[-1]["plato_coincidente"] is None


def test_solo_plato_excluye_los_restaurantes_sin_coincidencia(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    candidatos = [restaurante(1, "Café", 6000)]
    monkeypatch.setattr(recomendaciones, "listar_restaurantes", lambda **kwargs: candidatos)
    respuesta = client.post("/v1/recomendaciones", json={"plato": "café, origen"})
    assert respuesta.status_code == 200
    assert respuesta.json()[0]["plato_coincidente"]["precio"] == 6000
    respuesta = client.post("/v1/recomendaciones", json={"plato": "sopa"})
    assert respuesta.status_code == 200
    assert respuesta.json() == []


@pytest.mark.parametrize("preferencias", [{}, {"presupuesto": -1}, {"categoria": "con espacios"}])
def test_valida_las_preferencias(preferencias: dict) -> None:
    assert client.post("/v1/recomendaciones", json=preferencias).status_code == 422

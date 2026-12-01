import io
import json
from urllib.error import URLError
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi.testclient import TestClient

from app.api.v1 import catalogo
from app.main import app

client = TestClient(app)
RESTAURANTE = {
    "id": "33333333-0000-0000-0000-000000000003",
    "nombre": "Verde Café",
    "descripcion": None,
    "direccion": None,
    "categorias": {"nombre": "Saludable", "slug": "saludable"},
    "platos": [
        {
            "id": "11111111-1111-1111-1111-111111111111",
            "nombre": "Café de origen",
            "descripcion": None,
            "precio": 6000,
        }
    ],
    "horarios": [],
}


@pytest.fixture(autouse=True)
def configurar_supabase(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(catalogo.settings, "supabase_url", "https://test.supabase.co")
    monkeypatch.setattr(catalogo.settings, "supabase_anon_key", "sb_publishable_test")


@pytest.mark.parametrize("presupuesto", [None, 6000])
def test_listado_busca_platos_y_consulta_solo_el_catalogo_publico(
    monkeypatch: pytest.MonkeyPatch,
    presupuesto: int | None,
) -> None:
    def responder(solicitud, timeout):
        query = parse_qs(urlsplit(solicitud.full_url).query)
        assert query["estado"] == ["eq.activo"]
        assert query["platos.disponible"] == ["eq.true"]
        assert query["categorias.slug"] == ["eq.saludable"]
        assert "categorias!inner" in query["select"][0]
        assert ("platos!inner" in query["select"][0]) == (presupuesto is not None)
        if presupuesto is None:
            assert "platos.precio" not in query
        else:
            assert query["platos.precio"] == [f"lte.{presupuesto}"]
        assert solicitud.get_header("Apikey") == "sb_publishable_test"
        assert not solicitud.has_header("Authorization")
        return io.BytesIO(json.dumps([RESTAURANTE]).encode())

    monkeypatch.setattr(catalogo, "urlopen", responder)
    params = {"q": "cafe de origen", "categoria": "saludable"}
    if presupuesto is not None:
        params["presupuesto"] = str(presupuesto)
    response = client.get("/v1/restaurantes", params=params)
    assert response.status_code == 200
    assert [item["nombre"] for item in response.json()] == ["Verde Café"]


def test_rechaza_presupuesto_negativo() -> None:
    assert client.get("/v1/restaurantes", params={"presupuesto": -1}).status_code == 422


def test_detalle_de_restaurante_inexistente_devuelve_404(monkeypatch: pytest.MonkeyPatch) -> None:
    def responder(solicitud, timeout):
        query = parse_qs(urlsplit(solicitud.full_url).query)
        assert query["id"] == [f"eq.{RESTAURANTE['id']}"]
        assert query["estado"] == ["eq.activo"]
        return io.BytesIO(b"[]")

    monkeypatch.setattr(catalogo, "urlopen", responder)
    assert client.get(f"/v1/restaurantes/{RESTAURANTE['id']}").status_code == 404


def test_catalogo_inaccesible_devuelve_503(monkeypatch: pytest.MonkeyPatch) -> None:
    def responder(solicitud, timeout):
        raise URLError("sin conexión")

    monkeypatch.setattr(catalogo, "urlopen", responder)
    assert client.get("/v1/restaurantes").status_code == 503

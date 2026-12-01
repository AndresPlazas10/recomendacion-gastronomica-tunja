import io
import json
from urllib.error import URLError
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi.testclient import TestClient

from app.api.v1 import catalogo
from app.main import app

client = TestClient(app)
RESTAURANTE_ID = "33333333-0000-0000-0000-000000000003"
CAFE = {
    "id": "11111111-1111-1111-1111-111111111111",
    "nombre": "Café de origen",
    "descripcion": None,
    "precio": 6000,
}
BOWL = {
    "id": "22222222-2222-2222-2222-222222222222",
    "nombre": "Bowl de quinoa",
    "descripcion": None,
    "precio": 24000,
}


@pytest.fixture
def catalogo_configurado(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(catalogo.settings, "supabase_url", "https://test.supabase.co")
    monkeypatch.setattr(catalogo.settings, "supabase_anon_key", "sb_publishable_test")


@pytest.mark.parametrize(
    ("presupuesto", "platos_visibles", "coincidencia", "plato_en_presupuesto"),
    [
        (20000, [CAFE], None, CAFE),
        (24000, [CAFE, BOWL], BOWL, BOWL),
    ],
)
def test_recomienda_por_presupuesto_y_abre_el_menu_completo(
    monkeypatch: pytest.MonkeyPatch,
    catalogo_configurado: None,
    presupuesto: int,
    platos_visibles: list[dict],
    coincidencia: dict | None,
    plato_en_presupuesto: dict,
) -> None:
    def responder(solicitud, timeout):
        url = urlsplit(solicitud.full_url)
        query = parse_qs(url.query)
        assert url.path == "/rest/v1/restaurantes"
        assert query["estado"] == ["eq.activo"]
        assert query["platos.disponible"] == ["eq.true"]
        assert solicitud.get_header("Apikey") == "sb_publishable_test"
        assert not solicitud.has_header("Authorization")
        if "id" in query:
            assert query["id"] == [f"eq.{RESTAURANTE_ID}"]
            assert "platos.precio" not in query
            platos = [CAFE, BOWL]
        else:
            assert query["categorias.slug"] == ["eq.saludable"]
            assert query["platos.precio"] == [f"lte.{presupuesto}"]
            assert "platos!inner" in query["select"][0]
            platos = platos_visibles
        restaurante = {
            "id": RESTAURANTE_ID,
            "nombre": "Verde Café",
            "descripcion": None,
            "direccion": None,
            "categorias": {"nombre": "Saludable", "slug": "saludable"},
            "platos": platos,
            "horarios": [],
        }
        return io.BytesIO(json.dumps([restaurante]).encode())

    monkeypatch.setattr(catalogo, "urlopen", responder)
    respuesta = client.post(
        "/v1/recomendaciones",
        json={"categoria": "saludable", "presupuesto": presupuesto, "plato": "bowl de quinoa"},
    )
    assert respuesta.status_code == 200
    [recomendacion] = respuesta.json()
    assert recomendacion["restaurante"]["platos"] == platos_visibles
    assert recomendacion["plato_coincidente"] == coincidencia
    assert recomendacion["plato_en_presupuesto"] == {
        "nombre": plato_en_presupuesto["nombre"],
        "precio": plato_en_presupuesto["precio"],
    }

    detalle = client.get(f"/v1/restaurantes/{recomendacion['restaurante']['id']}")
    assert detalle.status_code == 200
    assert detalle.json()["platos"] == [CAFE, BOWL]


def test_distingue_el_catalogo_temporalmente_inaccesible_de_una_respuesta_vacia(
    monkeypatch: pytest.MonkeyPatch, catalogo_configurado: None
) -> None:
    preferencias = {"plato": "sopa desconocida"}
    solicitudes = iter([URLError("sin conexión"), b"[]"])

    def responder(solicitud, timeout):
        resultado = next(solicitudes)
        if isinstance(resultado, URLError):
            raise resultado
        return io.BytesIO(resultado)

    monkeypatch.setattr(catalogo, "urlopen", responder)
    sin_conexion = client.post("/v1/recomendaciones", json=preferencias)
    assert sin_conexion.status_code == 503

    recuperada = client.post("/v1/recomendaciones", json=preferencias)
    assert recuperada.status_code == 200
    assert recuperada.json() == []

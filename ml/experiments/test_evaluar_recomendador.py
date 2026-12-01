import unittest
from hashlib import sha256
from math import log2

from ml.experiments.evaluar_recomendador import (
    ALFABETICA,
    DATOS,
    POR_PLATO,
    REGLAS,
    CasosPorPlato,
    Experimento,
    calcular_metricas,
    evaluar,
    informe,
    informe_por_plato,
)


class EvaluarRecomendadorTest(unittest.TestCase):
    def setUp(self) -> None:
        self.datos = DATOS.read_bytes()
        self.experimento = Experimento.model_validate_json(self.datos)

    def test_metricas_con_una_lista_mas_corta_que_k(self) -> None:
        calculo = calcular_metricas(["otro", "acierto"], {"acierto", "ausente"}, 3)
        self.assertIsNotNone(calculo)
        assert calculo is not None
        self.assertAlmostEqual(calculo.precision, 1 / 3)
        self.assertEqual(calculo.recall, 0.5)
        self.assertAlmostEqual(calculo.ndcg, (1 / log2(3)) / (1 + 1 / log2(3)))
        self.assertIsNone(calcular_metricas([], set(), 3))

    def test_presupuesto_incluyente_e_independiente_del_orden_de_entrada(self) -> None:
        resultados = {r.caso.id: r for r in evaluar(self.experimento, 3)}
        self.assertIn("nube-de-harina", resultados["pizza-en-el-tope"].listas[REGLAS])
        empate = resultados["empate-en-10000"]
        self.assertEqual(
            empate.listas[REGLAS], ["cafe-del-roble", "cosecha-clara", "yema-del-huerto"]
        )
        invertido = self.experimento.model_copy(
            update={"restaurantes": list(reversed(self.experimento.restaurantes))}
        )
        self.assertEqual(
            [r.listas for r in evaluar(self.experimento, 3)],
            [r.listas for r in evaluar(invertido, 3)],
        )

    def test_oculta_restaurantes_inactivos_y_platos_indisponibles(self) -> None:
        resultados = {r.caso.id: r for r in evaluar(self.experimento, 3)}
        for caso in ("italiana-sin-opciones", "tipica-sin-opciones"):
            self.assertEqual(resultados[caso].listas, {REGLAS: [], ALFABETICA: []})
            self.assertIsNone(resultados[caso].metricas[REGLAS])

    def test_el_informe_versionado_coincide_con_la_corrida(self) -> None:
        esperado = DATOS.with_name("resultados_v1.md").read_text(encoding="utf-8")
        self.assertEqual(informe(self.experimento, 3, sha256(self.datos).hexdigest()), esperado)

    def test_prioriza_las_dos_sopas_y_respeta_el_tope_en_los_casos_reservados(self) -> None:
        original = next(c for c in self.experimento.casos if c.id == "sopa-sin-tope")
        sopa = original.model_copy(
            update={
                "preferencias": original.preferencias.model_copy(update={"plato": "sopa"}),
            }
        )
        experimento = self.experimento.model_copy(update={"casos": [sopa]})
        orden = evaluar(experimento, 3, comparar_plato=True)[0].listas[POR_PLATO]
        self.assertEqual(orden[:2], ["cerro-verde", "mirador-verde"])
        seleccion = CasosPorPlato.model_validate_json(
            DATOS.with_name("casos_plato_v2.json").read_bytes()
        )
        reservado = self.experimento.model_copy(update={"casos": seleccion.reservados})
        casos = {r.caso.id: r.listas[POR_PLATO] for r in evaluar(reservado, 3, comparar_plato=True)}
        self.assertEqual(casos["sopa-con-tope"][0], "cerro-verde")
        self.assertNotIn("mirador-verde", casos["sopa-con-tope"])
        self.assertEqual(casos["caldo-agotado"], [])

    def test_el_informe_v2_versionado_coincide_con_la_corrida(self) -> None:
        casos = DATOS.with_name("casos_plato_v2.json").read_bytes()
        huella = sha256(self.datos + b"\n" + casos).hexdigest()
        reporte = informe_por_plato(
            self.experimento, CasosPorPlato.model_validate_json(casos), 3, huella
        )
        self.assertEqual(reporte, DATOS.with_name("resultados_v2.md").read_text(encoding="utf-8"))

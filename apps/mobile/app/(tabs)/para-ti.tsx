import { Accion, Encabezado, Pagina } from "@/ui/catalogo";

export default function ParaTi() {
  return (
    <Pagina>
      <Encabezado titulo="Para ti" descripcion="Las recomendaciones personalizadas aún no están disponibles." />
      <Accion href="/explorar">Explorar restaurantes</Accion>
    </Pagina>
  );
}

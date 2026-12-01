import { Accion, Encabezado, Pagina } from "@/ui/catalogo";

export default function Perfil() {
  return (
    <Pagina>
      <Encabezado titulo="Perfil" descripcion="Estás explorando como visitante." />
      <Accion href="/auth/registro">Crear una cuenta</Accion>
    </Pagina>
  );
}

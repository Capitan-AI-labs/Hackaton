"use client";
// Página interna: todos los componentes puros a 360 px, para revisar contra la sección 8.
import { Aviso, BarraPestanas, BotonGrande, Encabezado, Etiqueta, FranjaSinSenal, Hoja, Pie, SelectorSegmentado } from "@/ui/basicos";
import { BarraEscritura, ChatEncabezado, ChipChat, Escribiendo, HojaListaWA, MensajeBot, Burbuja } from "@/ui/chat";
import { BotonServicio, FilaAgenda, TarjetaPlata, TarjetaSigue, TarjetaVacia } from "@/ui/hoy";
import { Monto } from "@/ui/Monto";
import { Barras, Cifras, Comparacion } from "@/ui/plata";

function Seccion({ titulo, children, fondo = "var(--color-papel)" }: { titulo: string; children: React.ReactNode; fondo?: string }) {
  return (
    <section className="mb-6">
      <div className="bg-tinta px-4 py-2 font-mono text-[12px] text-white">{titulo}</div>
      <div style={{ background: fondo }}>{children}</div>
    </section>
  );
}

const semana = [
  { etiqueta: "L", monto: 170, estado: "pasado" as const, detalle: "Lunes · Bs 170 · 9 cortes" },
  { etiqueta: "M", monto: 80, estado: "pasado" as const, detalle: "Martes · Bs 80 · 4 cortes" },
  { etiqueta: "X", monto: 200, estado: "pasado" as const, detalle: "Miércoles · Bs 200 · 10 cortes" },
  { etiqueta: "J", monto: 230, estado: "pasado" as const, detalle: "Jueves · Bs 230 · 11 cortes" },
  { etiqueta: "V", monto: 140, estado: "actual" as const, detalle: "Viernes · Bs 140 · 7 cortes" },
  { etiqueta: "S", monto: 0, estado: "futuro" as const, detalle: "Sábado · Bs 0 · 0 cortes" },
  { etiqueta: "D", monto: 0, estado: "futuro" as const, detalle: "Domingo · Bs 0 · 0 cortes" },
];

export default function PaginaUI() {
  return (
    <div className="mx-auto w-[360px] pb-20" style={{ ["--acento" as string]: "#E11D48" }}>
      <Seccion titulo="Hoy · encabezado + plata + sigue">
        <Encabezado nombre="Barbería Juan" ejemplo sonido={false} />
        <div className="space-y-4 px-4 pb-4">
          <TarjetaPlata monto={<Monto valor={140} />} subtitulo="7 cortes · 1 no vino" />
          <TarjetaSigue etiqueta="SIGUE · 16:00" nombre="Luis" detalle="Corte · Bs 20" anillo={1} />
        </div>
      </Seccion>
      <Seccion titulo="Monto rodando 140 → 160 (progreso 0,5) y esperando">
        <div className="space-y-4 p-4">
          <TarjetaPlata monto={<Monto valor={160} desde={140} progreso={0.5} escala={1.04} />} subtitulo="8 cortes · 1 no vino" />
          <TarjetaSigue etiqueta="ESPERANDO · 16:00" esperando nombre="Marco Antonio Quispe" detalle="Corte y barba · Bs 30" />
          <TarjetaVacia />
        </div>
      </Seccion>
      <Seccion titulo="Más tarde">
        <div className="px-4 py-3">
          <Etiqueta className="mb-1 text-tinta-2">Más tarde</Etiqueta>
          <FilaAgenda hora="16:30" tipo="ocupado" />
          <FilaAgenda hora="17:00" tipo="reserva" nombre="Marco" servicio="Corte y barba" precio={30} anillo={1} />
          <FilaAgenda hora="17:30" tipo="libre" />
          <FilaAgenda hora="18:00" tipo="libre" />
          <FilaAgenda hora="18:30" tipo="reserva" nombre="Dani" servicio="Corte" precio={20} />
          <Pie className="mt-6" />
        </div>
      </Seccion>
      <Seccion titulo="Botones, aviso y pestañas">
        <div className="space-y-3 p-4">
          <BotonGrande variante="tinta" className="w-full">+ Cliente</BotonGrande>
          <BotonGrande variante="acento" className="w-full">Crear local</BotonGrande>
          <BotonGrande variante="borde" className="w-full">Ver mi QR</BotonGrande>
          <Aviso texto="Luis llegó · Bs 20" accion="Deshacer" />
          <Aviso texto="Nueva reserva: Luis, 16:00" />
        </div>
        <BarraPestanas activa="hoy" />
        <FranjaSinSenal />
      </Seccion>
      <Seccion titulo="Hoja: ¿Qué le hiciste?" fondo="rgba(14,14,16,0.4)">
        <div className="pt-10">
          <Hoja titulo="¿Qué le hiciste?">
            <div className="space-y-2">
              <BotonServicio nombre="Corte" precio={20} />
              <BotonServicio nombre="Corte y barba" precio={30} />
              <BotonServicio nombre="Barba" precio={10} />
            </div>
          </Hoja>
        </div>
      </Seccion>
      <Seccion titulo="Mi plata · semana">
        <Encabezado nombre="Barbería Juan" />
        <div className="space-y-5 px-4 pb-6">
          <SelectorSegmentado valor="semana" opciones={[{ valor: "hoy", texto: "Hoy" }, { valor: "semana", texto: "Semana" }, { valor: "mes", texto: "Mes" }]} />
          <div>
            <Etiqueta className="text-tinta-2">Esta semana</Etiqueta>
            <div className="mt-2"><Monto valor={820} tamano="secundario" /></div>
            <div className="mt-1"><Comparacion texto="↑ Bs 90 más que la semana pasada" tono="sube" /></div>
          </div>
          <Barras barras={semana} seleccion={3} />
          <Cifras items={[{ valor: 41, etiqueta: "Cortes" }, { valor: 3, etiqueta: "No vinieron" }, { valor: 6, etiqueta: "Sin reserva" }]} />
          <p className="text-cuerpo text-tinta">Tu martes está flojo.</p>
          <Comparacion texto="↓ Bs 40 menos que la semana pasada" tono="baja" />
        </div>
        <BarraPestanas activa="plata" />
      </Seccion>
      <Seccion titulo="Simulador de WhatsApp" fondo="var(--color-wa-fondo)">
        <ChatEncabezado emoji="💈" nombre="Barbería Juan" />
        <div className="pb-3">
          <ChipChat aviso>Simulación de WhatsApp · Datos de ejemplo</ChipChat>
          <ChipChat>Hoy</ChipChat>
          <Burbuja direccion="out" hora="15:21">hola</Burbuja>
          <MensajeBot hora="15:21" saliente={{ tipo: "botones", texto: "Barbería Juan 💈\n¿Cuándo vienes?", botones: [{ id: "a", titulo: "Hoy 16:00" }, { id: "b", titulo: "Hoy 17:30" }, { id: "c", titulo: "Otra hora" }] }} deshabilitado elegido="a" />
          <Burbuja direccion="out" hora="15:21">Hoy 16:00</Burbuja>
          <MensajeBot hora="15:21" saliente={{ tipo: "botones", texto: "¿Qué te hacemos?", botones: [{ id: "s1", titulo: "Corte Bs 20" }, { id: "s2", titulo: "Corte+barba Bs 30" }, { id: "s3", titulo: "Barba Bs 10" }] }} />
          <MensajeBot hora="15:22" saliente={{ tipo: "texto", texto: 'Listo, Luis ✅\nHoy 16:00 · Corte · Bs 20\nSi no puedes venir, escribe "cancelar".' }} />
          <MensajeBot hora="15:22" saliente={{ tipo: "lista", texto: "Estos son los horarios libres 👇", boton: "Ver horarios", secciones: [] }} />
          <MensajeBot hora="15:23" saliente={{ tipo: "contacto", texto: "Te paso su contacto 👉", nombre: "Juan", telefono: "+591 70000001" }} />
          <Escribiendo fase={0.25} />
        </div>
        <BarraEscritura valor="" sugerencia={'Escribir "hola"'} />
      </Seccion>
      <Seccion titulo="Lista de WhatsApp" fondo="rgba(14,14,16,0.4)">
        <div className="pt-10">
          <HojaListaWA titulo="Ver horarios" elegida="h2" secciones={[{ titulo: "Hoy", filas: [{ id: "h1", titulo: "18:00" }, { id: "h2", titulo: "19:00" }, { id: "h3", titulo: "19:30" }] }, { titulo: "Mañana", filas: [{ id: "h4", titulo: "9:00" }, { id: "h5", titulo: "9:30", descripcion: "Bs 20" }] }]} />
        </div>
      </Seccion>
    </div>
  );
}

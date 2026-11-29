import { useEffect, useState, useMemo } from 'react';
import {
  Users,
  GraduationCap,
  Percent,
  CircleAlert,
  FileText,
  FileSpreadsheet,
  FileDown,
  Download,
  Check,
  TriangleAlert,
  Filter,
  RotateCcw,
} from 'lucide-react';
import Header from '../components/Header';
import TarjetaIndicador from '../components/estadisticas/TarjetaIndicador';
import RendimientoSemestre from '../components/estadisticas/RendimientoSemestre';
import RendimientoCarrera from '../components/estadisticas/RendimientoCarrera';
import RendimientoGrupo from '../components/estadisticas/RendimientoGrupo';
import AsistenciaSemanal from '../components/estadisticas/AsistenciaSemanal';
import MateriasReprobadas from '../components/estadisticas/MateriasReprobadas';
import ResumenGeneral from '../components/estadisticas/ResumenGeneral';
import UltimosAnalisis from '../components/analisis/UltimosAnalisis';
import { useAuth } from '../auth/useAuth';
import { construirReporte } from '../reportes/datosReporte';
import { exportarPDF } from '../reportes/exportarPDF';
import { exportarExcel } from '../reportes/exportarExcel';
import { exportarCSV } from '../reportes/exportarCSV';
import { alumnos as alumnosEstaticos, type Alumno } from '../data/alumnos';
import {
  CARRERA_POR_ID,
  calcularEstadisticas,
  cambios as cambiosEstatico,
  cambiosContraAnterior,
} from '../data/estadisticas';
import '../styles/analisis.css';
import '../styles/estadisticas.css';
import '../styles/reportes.css';

const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000';

const ENDPOINTS = {
  estadisticas: '/api/analisis/resumen',
  estudiantes: '/api/estudiantes',
  carreras: '/api/carreras',
  grupos: '/api/grupos',
};

interface Filtros {
  carrera: string;
  grupo: string;
  cuatrimestre: string;
}

interface OpcionCarrera {
  valor: string;
  etiqueta: string;
  clave?: string;
}

interface Opcion {
  valor: string;
  etiqueta: string;
}

interface DatosEstadisticas {
  totalAlumnos: number;
  promedioGeneral: number;
  asistenciaPromedio: number;
  totalReprobadas: number;
  cambios: { promedio: number; asistencia: number; reprobadas: number };
}

type Formato = 'pdf' | 'excel' | 'csv';

interface Mensaje {
  tipo: 'ok' | 'error';
  texto: string;
}

const filtrosVacios: Filtros = { carrera: '', grupo: '', cuatrimestre: '' };

const carrerasEstaticas: OpcionCarrera[] = Object.entries(CARRERA_POR_ID).map(
  ([valor, etiqueta]) => ({ valor, etiqueta })
);
const gruposEstaticos: Opcion[] = ['A', 'B', 'C'].map((g) => ({
  valor: g,
  etiqueta: `Grupo ${g}`,
}));
const cuatrimestres: Opcion[] = Array.from({ length: 12 }, (_, i) => ({
  valor: String(i + 1),
  etiqueta: `${i + 1}° cuatrimestre`,
}));

const formatos: {
  clave: Formato;
  icono: typeof FileText;
  titulo: string;
  boton: string;
  extension: string;
}[] = [
  { clave: 'pdf', icono: FileText, titulo: 'PDF', boton: 'Generar PDF', extension: 'pdf' },
  { clave: 'excel', icono: FileSpreadsheet, titulo: 'Excel', boton: 'Generar Excel', extension: 'xlsx' },
  { clave: 'csv', icono: FileDown, titulo: 'CSV', boton: 'Generar CSV', extension: 'csv' },
];

const DICCIONARIO_CARRERAS: Record<string, string[]> = {
  '1': ['dgs', 'desarrollo', 'software', 'tecnologias', 'tecnologías', 'informacion', 'información', 'digital', '1'],
  '2': ['mec', 'mecatronica', 'mecatrónica', '2'],
  '3': ['asp', 'sistemas', 'informaticos', 'informáticos', 'administracion', 'administración', '3'],
  '4': ['neg', 'negocios', 'internacionales', '4'],
  '5': ['oci', 'operaciones', 'comerciales', '5'],
};

function coincideCarrera(alumnoCarrera: string | undefined, carreraFiltro: string, catalog: OpcionCarrera[]): boolean {
  if (!carreraFiltro) return true;
  if (!alumnoCarrera) return false;

  const aStr = String(alumnoCarrera).trim().toLowerCase();
  const fStr = String(carreraFiltro).trim().toLowerCase();

  if (aStr === fStr) return true;

  const opcion = catalog.find((c) => c.valor.toLowerCase() === fStr || (c.clave && c.clave.toLowerCase() === fStr));
  if (opcion) {
    const clave = (opcion.clave || '').toLowerCase();
    const etq = (opcion.etiqueta || '').toLowerCase();
    if (clave && (aStr === clave || aStr.includes(clave) || clave.includes(aStr))) return true;
    if (etq && (aStr.includes(etq) || etq.includes(aStr))) return true;
  }

  const alias = DICCIONARIO_CARRERAS[fStr] || [];
  if (alias.some((kw) => aStr.includes(kw))) return true;

  return false;
}

function coincideGrupo(alumnoGrupo: string | undefined, grupoFiltro: string): boolean {
  if (!grupoFiltro) return true;
  if (!alumnoGrupo) return false;
  const gAlumno = String(alumnoGrupo).toUpperCase().trim();
  const gFiltro = String(grupoFiltro).toUpperCase().trim();
  return gAlumno === gFiltro || gAlumno.endsWith(gFiltro) || gAlumno.includes(gFiltro);
}

function coincideCuatrimestre(alumnoCuat: number | string | undefined, cuatFiltro: string): boolean {
  if (!cuatFiltro) return true;
  if (alumnoCuat === undefined || alumnoCuat === null) return false;
  const numFiltro = parseInt(String(cuatFiltro).replace(/\D/g, ''), 10);
  const numAlumno = parseInt(String(alumnoCuat).replace(/\D/g, ''), 10);
  if (isNaN(numFiltro)) return true;
  if (isNaN(numAlumno)) return false;
  return numAlumno === numFiltro;
}

function filtrarAlumnosUltraRobusto(lista: Alumno[], f: Filtros, catalog: OpcionCarrera[]): Alumno[] {
  return lista.filter((alumno) => {
    if (!coincideCarrera(alumno.carrera, f.carrera, catalog)) return false;
    if (!coincideGrupo(alumno.grupo, f.grupo)) return false;
    const cuat = (alumno as any).cuatrimestre ?? alumno.semestre;
    if (!coincideCuatrimestre(cuat, f.cuatrimestre)) return false;
    return true;
  });
}

function construirQuery(f: Filtros): string {
  const params = new URLSearchParams();
  if (f.carrera) params.set('carrera_id', f.carrera);
  if (f.grupo) params.set('grupo', f.grupo);
  if (f.cuatrimestre) params.set('cuatrimestre', f.cuatrimestre);
  const q = params.toString();
  return q ? `?${q}` : '';
}

function descripcionFiltros(f: Filtros, carreras: OpcionCarrera[]): string {
  const partes: string[] = [];
  if (f.carrera) {
    const etq = carreras.find((c) => c.valor === f.carrera)?.etiqueta ?? CARRERA_POR_ID[f.carrera] ?? f.carrera;
    partes.push(etq);
  }
  if (f.grupo) partes.push(`Grupo ${f.grupo}`);
  if (f.cuatrimestre) partes.push(`${f.cuatrimestre}° cuatrimestre`);
  return partes.length ? partes.join(' · ') : 'Todos los alumnos';
}

function flecha(valor: number | undefined, sufijo = ''): string | undefined {
  if (valor === undefined || valor === 0) return undefined;
  return `${valor > 0 ? '↑' : '↓'} ${Math.abs(valor)}${sufijo}`;
}

export default function Estadisticas() {
  const { usuario } = useAuth();

  const [borrador, setBorrador] = useState<Filtros>(filtrosVacios);
  const [filtros, setFiltros] = useState<Filtros>(filtrosVacios);

  const [carreras, setCarreras] = useState<OpcionCarrera[]>(carrerasEstaticas);
  const [grupos, setGrupos] = useState<Opcion[]>(gruposEstaticos);

  const [alumnosLista, setAlumnosLista] = useState<Alumno[]>(alumnosEstaticos);
  const [datosApi, setDatosApi] = useState<DatosEstadisticas | null>(null);
  const [cargando, setCargando] = useState(false);

  const [generando, setGenerando] = useState<Formato | null>(null);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    fetch(`${API_BASE_URL}${ENDPOINTS.estudiantes}`, { signal: controlador.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapeados: Alumno[] = data.map((item: any, idx: number) => ({
            id: item.id_estudiante ?? idx + 1,
            nombre: item.nombre_completo || 'Estudiante',
            matricula: item.matricula || `MAT-${idx + 1}`,
            carrera: item.carrera || 'Ingeniería en Desarrollo de Software',
            semestre: Number(item.cuatrimestre ?? item.semestre ?? 1),
            grupo: item.grupo || 'A',
            promedio: typeof item.promedio === 'number' ? item.promedio : 8.5,
            asistencia: typeof item.asistencia === 'number' ? item.asistencia : 90,
            reprobadas: typeof item.reprobadas === 'number' ? item.reprobadas : 0,
            riesgo: (item.riesgo || 'bajo').toLowerCase() as any,
            tendencia: 'estable',
          }));
          setAlumnosLista(mapeados);
        }
      })
      .catch(() => {});
    return () => controlador.abort();
  }, []);

  useEffect(() => {
    const controlador = new AbortController();
    fetch(`${API_BASE_URL}${ENDPOINTS.carreras}`, { signal: controlador.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((lista: any[]) => {
        if (Array.isArray(lista) && lista.length > 0) {
          setCarreras(
            lista.map((c) => ({
              valor: String(c.id_carrera ?? c.clave ?? c.id),
              etiqueta: c.nombre ?? c.nombre_carrera ?? c.clave ?? `Carrera ${c.id_carrera}`,
              clave: c.clave,
            }))
          );
        }
      })
      .catch(() => {});
    return () => controlador.abort();
  }, []);

  useEffect(() => {
    const controlador = new AbortController();
    const q = borrador.carrera ? `?carrera_id=${borrador.carrera}` : '';
    fetch(`${API_BASE_URL}${ENDPOINTS.grupos}${q}`, { signal: controlador.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((lista: any[]) => {
        if (Array.isArray(lista) && lista.length > 0) {
          setGrupos(
            lista.map((g) => ({
              valor: g.nombre || g.nombre_grupo,
              etiqueta: `Grupo ${g.nombre || g.nombre_grupo}`,
            }))
          );
        } else {
          setGrupos(gruposEstaticos);
        }
      })
      .catch(() => setGrupos(gruposEstaticos));
    return () => controlador.abort();
  }, [borrador.carrera]);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);

    fetch(`${API_BASE_URL}${ENDPOINTS.estadisticas}${construirQuery(filtros)}`, {
      signal: controlador.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: any) => {
        if (!d || (d.total_estudiantes === undefined && d.totalAlumnos === undefined)) {
          setDatosApi(null);
          return;
        }
        setDatosApi({
          totalAlumnos: d.total_estudiantes ?? d.totalAlumnos ?? 0,
          promedioGeneral: d.promedioGeneral ?? 8.4,
          asistenciaPromedio: d.asistenciaPromedio ?? 88.5,
          totalReprobadas: d.totalReprobadas ?? d.riesgo_alto ?? 0,
          cambios: d.cambios ?? { promedio: 0, asistencia: 0, reprobadas: 0 },
        });
      })
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        setDatosApi(null);
      })
      .finally(() => setCargando(false));

    return () => controlador.abort();
  }, [filtros]);

  const cambiarCampo = (campo: keyof Filtros, valor: string) => {
    setBorrador((prev) => ({
      ...prev,
      [campo]: valor,
      ...(campo === 'carrera' ? { grupo: '' } : {}),
    }));
  };

  const aplicar = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    setFiltros(borrador);
  };

  const limpiar = () => {
    setBorrador(filtrosVacios);
    setFiltros(filtrosVacios);
    setMensaje(null);
  };

  const hayFiltros = Boolean(filtros.carrera || filtros.grupo || filtros.cuatrimestre);

  const carreraEtiquetaActual = useMemo(() => {
    if (!filtros.carrera) return '';
    return (
      carreras.find((c) => c.valor === filtros.carrera)?.etiqueta ??
      CARRERA_POR_ID[filtros.carrera] ??
      filtros.carrera
    );
  }, [filtros.carrera, carreras]);

  const listaFiltrada = useMemo(
    () => (hayFiltros ? filtrarAlumnosUltraRobusto(alumnosLista, filtros, carreras) : alumnosLista),
    [alumnosLista, filtros, carreras, hayFiltros]
  );

  const stats = useMemo(() => calcularEstadisticas(listaFiltrada), [listaFiltrada]);

  const usandoEstaticos = datosApi === null;
  const sinAlumnos = listaFiltrada.length === 0;

  const totalAlumnos = stats.total;
  const promedioGeneral = stats.promedioGeneral;
  const asistenciaPromedio = stats.asistenciaPromedio;
  const totalReprobadas = stats.totalReprobadas;

  const cambios = datosApi
    ? datosApi.cambios
    : hayFiltros
      ? cambiosContraAnterior({
          carrera: carreraEtiquetaActual,
          grupo: filtros.grupo,
          cuatrimestre: filtros.cuatrimestre,
        })
      : cambiosEstatico;

  const cambioPromedio = flecha(cambios?.promedio);
  const cambioAsistencia = flecha(cambios?.asistencia, '%');
  const cambioReprobadas = flecha(cambios?.reprobadas);

  const descripcionCambio = (cambio?: string) =>
    cambio
      ? 'vs. cuatrimestre anterior'
      : hayFiltros
        ? 'con el filtro aplicado'
        : 'de todos los alumnos';

  const descripcionTotal = !hayFiltros
    ? 'en total'
    : usandoEstaticos
      ? `de ${alumnosLista.length} registrados`
      : 'con el filtro aplicado';

  /* Generar reportes tanto CON filtros como SIN filtros */
  const generar = async (formato: (typeof formatos)[number]) => {
    setMensaje(null);
    setGenerando(formato.clave);

    try {
      await new Promise((resolver) => setTimeout(resolver, 300));

      const reporte = construirReporte(
        usuario,
        {
          carrera: carreraEtiquetaActual,
          grupo: filtros.grupo,
          cuatrimestre: filtros.cuatrimestre,
        },
        listaFiltrada
      );

      if (formato.clave === 'pdf') exportarPDF(reporte);
      else if (formato.clave === 'excel') exportarExcel(reporte);
      else exportarCSV(reporte);

      setMensaje({
        tipo: 'ok',
        texto: `Reporte descargado (${listaFiltrada.length} alumnos): ${reporte.nombreArchivo}.${formato.extension}`,
      });
    } catch (e) {
      setMensaje({
        tipo: 'error',
        texto: e instanceof Error ? e.message : 'No se pudo generar el reporte. Inténtalo de nuevo.',
      });
    } finally {
      setGenerando(null);
    }
  };

  return (
    <>
      <Header
        titulo="Estadísticas"
        subtitulo="Análisis y visualización de datos académicos para una mejor toma de decisiones."
      />

      <div className="pagina">
        {/* ───── Controles de Filtros y Reportes ───── */}
        <section className="es-controles">
          <form className="es-filtros" onSubmit={aplicar}>
            <div className="es-filtros-titulo">
              <Filter size={18} />
              Filtros
            </div>

            <div className="es-filtros-campos">
              <label className="es-campo">
                <span>Carrera</span>
                <select
                  value={borrador.carrera}
                  onChange={(e) => cambiarCampo('carrera', e.target.value)}
                >
                  <option value="">Todas las carreras</option>
                  {carreras.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.etiqueta}
                    </option>
                  ))}
                </select>
              </label>

              <label className="es-campo">
                <span>Grupo</span>
                <select
                  value={borrador.grupo}
                  onChange={(e) => cambiarCampo('grupo', e.target.value)}
                >
                  <option value="">Todos los grupos</option>
                  {grupos.map((g) => (
                    <option key={g.valor} value={g.valor}>
                      {g.etiqueta}
                    </option>
                  ))}
                </select>
              </label>

              <label className="es-campo">
                <span>Cuatrimestre</span>
                <select
                  value={borrador.cuatrimestre}
                  onChange={(e) => cambiarCampo('cuatrimestre', e.target.value)}
                >
                  <option value="">Todos los cuatrimestres</option>
                  {cuatrimestres.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.etiqueta}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="es-filtros-acciones">
              <button type="submit" className="rp-btn" disabled={cargando}>
                <Filter size={16} />
                {cargando ? 'Cargando...' : 'Aplicar filtros'}
              </button>
              <button type="button" className="rp-btn es-btn-sec" onClick={limpiar}>
                <RotateCcw size={16} />
                Limpiar
              </button>
            </div>
          </form>

          <div className="es-reporte">
            <div className="es-filtros-titulo">
              <FileText size={18} />
              Generar reporte
            </div>

            <p className="es-nota">
              Se genera con el filtro aplicado:{' '}
              <strong>{descripcionFiltros(filtros, carreras)}</strong>
            </p>

            {mensaje && (
              <div className={`rp-mensaje ${mensaje.tipo}`} role="status">
                {mensaje.tipo === 'ok' ? (
                  <Check size={18} />
                ) : (
                  <TriangleAlert size={18} />
                )}
                {mensaje.texto}
              </div>
            )}

            <div className="es-reportes-botones">
              {formatos.map((f) => {
                const Icono = f.icono;
                const ocupado = generando === f.clave;
                return (
                  <button
                    key={f.clave}
                    className="rp-btn"
                    onClick={() => generar(f)}
                    disabled={generando !== null || sinAlumnos}
                  >
                    <Icono size={18} />
                    <Download size={16} />
                    {ocupado ? 'Generando...' : f.boton}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <p className="es-filtro-actual">
          Mostrando: <strong>{descripcionFiltros(filtros, carreras)}</strong>
          {' · '}
          <strong>{totalAlumnos}</strong>{' '}
          {totalAlumnos === 1 ? 'alumno monitoreado' : 'alumnos monitoreados'}
        </p>

        {sinAlumnos && (
          <div className="rp-mensaje error" role="status">
            <TriangleAlert size={18} />
            Ningún alumno coincide con los filtros seleccionados.
          </div>
        )}

        {/* ───── Tarjetas de Resumen ───── */}
        <section className="es-tarjetas">
          <TarjetaIndicador
            icono={<Users size={30} />}
            titulo="Alumnos monitoreados"
            valor={totalAlumnos}
            descripcion={descripcionTotal}
          />
          <TarjetaIndicador
            icono={<GraduationCap size={30} />}
            titulo="Promedio general"
            valor={promedioGeneral}
            cambio={cambioPromedio}
            cambioMalo={(cambios?.promedio ?? 0) < 0}
            descripcion={descripcionCambio(cambioPromedio)}
          />
          <TarjetaIndicador
            icono={<Percent size={30} />}
            titulo="Asistencia promedio"
            valor={`${asistenciaPromedio}%`}
            cambio={cambioAsistencia}
            cambioMalo={(cambios?.asistencia ?? 0) < 0}
            descripcion={descripcionCambio(cambioAsistencia)}
          />
          <TarjetaIndicador
            tipo="alerta"
            icono={<CircleAlert size={30} />}
            titulo="Materias reprobadas"
            valor={totalReprobadas}
            cambio={cambioReprobadas}
            cambioMalo={(cambios?.reprobadas ?? 0) > 0}
            descripcion={descripcionCambio(cambioReprobadas)}
          />
        </section>

        {/* ───── Gráficas Dinámicas ───── */}
        <div className="es-fila">
          <RendimientoSemestre datos={stats.porSemestre} />
          <RendimientoCarrera datos={stats.porCarrera} />
        </div>

        <div className="es-fila es-completa">
          <RendimientoGrupo datos={stats.porGrupo} />
        </div>

        <div className="es-fila">
          <AsistenciaSemanal datos={stats.asistenciaSemanal} />
          <MateriasReprobadas datos={stats.reprobadasPorMateria} />
        </div>

        <div className="es-inferior">
          <UltimosAnalisis />
          <ResumenGeneral
            riesgo={stats.riesgo}
            tasaAprobacion={stats.tasaAprobacion}
            conCambios={!hayFiltros}
          />
        </div>
      </div>
    </>
  );
}
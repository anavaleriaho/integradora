import React, { useEffect, useState, useMemo } from 'react';
import { Users, TriangleAlert, CircleAlert, CircleCheck, Search, RefreshCw, X } from 'lucide-react';
import Header from '../components/Header';
import TarjetaResumen from '../components/alumnos/TarjetaResumen';
import TablaAlumnos from '../components/alumnos/TablaAlumnos';
import ResumenRapido from '../components/alumnos/ResumenRapido';
import { getEstudiantes, type EstudianteAPI } from '../services/api';
import '../styles/alumnos.css';

const POR_PAGINA = 7;

interface Filtros {
  busqueda: string;
  riesgo: string;
  carrera: string;
  cuatrimestre: string;
  grupo: string;
}

const filtrosIniciales: Filtros = {
  busqueda: '',
  riesgo: 'todos',
  carrera: 'todas',
  cuatrimestre: 'todos',
  grupo: 'todos',
};

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState<EstudianteAPI[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState<Filtros>(filtrosIniciales);
  const [pagina, setPagina] = useState(1);
  const [actualizando, setActualizando] = useState(false);

  const cargarDatos = async () => {
    try {
      setActualizando(true);
      const data = await getEstudiantes();
      setAlumnos(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error al cargar datos:", err);
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const carrerasDisponibles = useMemo(() => {
    return Array.from(new Set(alumnos.map((a) => a.carrera).filter(Boolean)));
  }, [alumnos]);

  const cuatrimestresDisponibles = Array.from({ length: 12 }, (_, i) => i + 1);
  const gruposDisponibles = ['A', 'B', 'C'];

  const total = alumnos.length;
  const contar = (riesgo: string) => alumnos.filter((a) => (a.riesgo || '').toLowerCase() === riesgo).length;
  const porcentaje = (riesgo: string) => (total === 0 ? '0.0' : ((contar(riesgo) / total) * 100).toFixed(1));

  const filtrados = useMemo(() => {
    return alumnos.filter((a) => {
      const texto = (filtros.busqueda || "").toLowerCase();
      const coincideTexto =
        filtros.busqueda === '' ||
        (a.nombre_completo || '').toLowerCase().includes(texto) ||
        (a.matricula || '').toLowerCase().includes(texto) ||
        (a.carrera || '').toLowerCase().includes(texto);

      const coincideRiesgo =
        filtros.riesgo === 'todos' || (a.riesgo || '').toLowerCase() === filtros.riesgo.toLowerCase();

      const coincideCarrera =
        filtros.carrera === 'todas' || (a.carrera || '').toLowerCase() === filtros.carrera.toLowerCase();

      const coincideCuatrimestre =
        filtros.cuatrimestre === 'todos' || String(a.cuatrimestre ?? 1) === filtros.cuatrimestre;

      const coincideGrupo =
        filtros.grupo === 'todos' || (a.grupo || '').toUpperCase() === filtros.grupo.toUpperCase();

      return coincideTexto && coincideRiesgo && coincideCarrera && coincideCuatrimestre && coincideGrupo;
    });
  }, [alumnos, filtros]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const cambiarFiltros = (cambios: Partial<Filtros>) => {
    setFiltros((prev) => ({ ...prev, ...cambios }));
    setPagina(1);
  };

  const limpiar = () => {
    setFiltros(filtrosIniciales);
    setPagina(1);
  };

  return (
    <>
      <Header titulo="Alumnos" subtitulo="Consulta y gestiona la información de los estudiantes." />
      
      <div className="pagina">
        {/* Tarjetas de Resumen Superiores */}
        <section className="al-tarjetas">
          <TarjetaResumen tipo="total" icono={<Users size={30} />} titulo="Total de alumnos" numero={total} descripcion="registrados" />
          <TarjetaResumen tipo="alto" icono={<TriangleAlert size={30} />} titulo="Riesgo alto" numero={contar('alto')} descripcion={`${porcentaje('alto')}% del total`} />
          <TarjetaResumen tipo="medio" icono={<CircleAlert size={30} />} titulo="Riesgo medio" numero={contar('medio')} descripcion={`${porcentaje('medio')}% del total`} />
          <TarjetaResumen tipo="bajo" icono={<CircleCheck size={30} />} titulo="Riesgo bajo" numero={contar('bajo')} descripcion={`${porcentaje('bajo')}% del total`} />
        </section>

        {/* Barra de Filtros */}
        <section className="al-toolbar">
          <div className="al-buscador">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar alumno (nombre, matrícula...)"
              value={filtros.busqueda}
              onChange={(e) => cambiarFiltros({ busqueda: e.target.value })}
            />
          </div>

          <select className="al-select" value={filtros.riesgo} onChange={(e) => cambiarFiltros({ riesgo: e.target.value })}>
            <option value="todos">Todos los niveles de riesgo</option>
            <option value="alto">Riesgo alto</option>
            <option value="medio">Riesgo medio</option>
            <option value="bajo">Riesgo bajo</option>
          </select>

          <select className="al-select" value={filtros.carrera} onChange={(e) => cambiarFiltros({ carrera: e.target.value })}>
            <option value="todas">Todas las carreras</option>
            {carrerasDisponibles.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select className="al-select" value={filtros.cuatrimestre} onChange={(e) => cambiarFiltros({ cuatrimestre: e.target.value })}>
            <option value="todos">Todos los cuatrimestres</option>
            {cuatrimestresDisponibles.map((c) => (
              <option key={c} value={String(c)}>{c}° Cuatrimestre</option>
            ))}
          </select>

          <select className="al-select" value={filtros.grupo} onChange={(e) => cambiarFiltros({ grupo: e.target.value })}>
            <option value="todos">Todos los grupos</option>
            {gruposDisponibles.map((g) => (
              <option key={g} value={g}>Grupo {g}</option>
            ))}
          </select>

          {(filtros.busqueda || filtros.riesgo !== 'todos' || filtros.carrera !== 'todas' || filtros.cuatrimestre !== 'todos' || filtros.grupo !== 'todos') && (
            <button className="al-limpiar" onClick={limpiar}>
              <X size={14} /> Limpiar
            </button>
          )}

          <button className="al-actualizar" onClick={cargarDatos} disabled={actualizando}>
            <RefreshCw size={18} className={actualizando ? 'al-girando' : ''} />
            {actualizando ? 'Actualizando...' : 'Actualizar lista'}
          </button>
        </section>

        {/* Contenedor Principal: Tabla arriba y Resumen Rápido abajo */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
          {cargando ? (
            <p style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Cargando alumnos desde la base de datos...</p>
          ) : (
            <>
              <TablaAlumnos
                lista={visibles}
                totalFiltrados={filtrados.length}
                pagina={paginaActual}
                totalPaginas={totalPaginas}
                onPagina={setPagina}
                onRecargar={cargarDatos}
              />

              {/* Mensaje de Resumen Rápido posicionado abajo */}
              <div style={{ marginTop: '8px', maxWidth: '420px' }}>
                <ResumenRapido altos={contar('alto')} />
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
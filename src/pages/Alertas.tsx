import React, { useEffect, useState, useMemo } from 'react';
import {
  TriangleAlert,
  CircleAlert,
  Search,
  RefreshCw,
  X,
} from 'lucide-react';
import Header from '../components/Header';
import ResumenCard from '../components/ResumenCard';
import AlumnoCard from '../components/AlumnoCard';
import { getEstudiantes, predecirRiesgo, type EstudianteAPI } from '../services/api';
import type { NivelRiesgo } from '../types';

interface Filtros {
  busqueda: string;
  nivel: 'todos' | 'alto' | 'medio';
  carrera: string;
  semestre: string;
}

const filtrosIniciales: Filtros = {
  busqueda: '',
  nivel: 'todos',
  carrera: 'todas',
  semestre: 'todos',
};

export default function Alertas() {
  const [estudiantes, setEstudiantes] = useState<EstudianteAPI[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const [actualizando, setActualizando] = useState<boolean>(false);

  const [filtros, setFiltros] = useState<Filtros>(filtrosIniciales);

  const cargarDatos = async () => {
    try {
      setActualizando(true);
      setErrorMsg(null);
      const data = await getEstudiantes();
      setEstudiantes(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Error al cargar alertas:', err);
      setErrorMsg('No se pudo obtener la información desde la API.');
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleReevaluar = async (id: number) => {
    try {
      setProcesandoId(id);
      await predecirRiesgo(id);
      await cargarDatos();
    } catch (err) {
      alert('Error al recalcular la predicción con el modelo IA.');
    } finally {
      setProcesandoId(null);
    }
  };

  const estudiantesAlertas = useMemo(() => {
    if (!Array.isArray(estudiantes)) return [];
    return estudiantes.filter((e) => {
      if (!e) return false;
      const r = (e.riesgo || '').toLowerCase();
      return r === 'alto' || r === 'medio';
    });
  }, [estudiantes]);

  const carreras = useMemo(() => {
    return Array.from(
      new Set(estudiantesAlertas.map((a) => a?.carrera).filter(Boolean))
    );
  }, [estudiantesAlertas]);

  const semestres = Array.from({ length: 12 }, (_, i) => i + 1);

  const contar = (n: 'alto' | 'medio') =>
    estudiantesAlertas.filter((a) => (a?.riesgo || '').toLowerCase() === n).length;

  const filtrados = useMemo(() => {
    return estudiantesAlertas
      .filter((a) => {
        if (!a) return false;
        const texto = (filtros.busqueda || '').toLowerCase().trim();
        const nombre = (a.nombre_completo || '').toLowerCase();
        const matricula = (a.matricula || '').toLowerCase();
        const carrera = (a.carrera || '').toLowerCase();

        const coincideTexto =
          texto === '' ||
          nombre.includes(texto) ||
          matricula.includes(texto) ||
          carrera.includes(texto);

        const riesgoActual = (a.riesgo || '').toLowerCase();
        const coincideNivel =
          filtros.nivel === 'todos' || riesgoActual === filtros.nivel;

        const coincideCarrera =
          filtros.carrera === 'todas' ||
          carrera === (filtros.carrera || '').toLowerCase();

        const cuatri = String(a.cuatrimestre ?? a.semestre ?? 1);
        const coincideSemestre =
          filtros.semestre === 'todos' || cuatri === String(filtros.semestre);

        return coincideTexto && coincideNivel && coincideCarrera && coincideSemestre;
      })
      .sort((a, b) => (b.probabilidad ?? 0) - (a.probabilidad ?? 0));
  }, [estudiantesAlertas, filtros]);

  const cambiarFiltro = (cambios: Partial<Filtros>) => {
    setFiltros((prev) => ({ ...prev, ...cambios }));
  };

  const limpiarFiltros = () => {
    setFiltros(filtrosIniciales);
  };

  if (cargando) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
        Cargando el panel de alertas de riesgo...
      </div>
    );
  }

  return (
    <>
      <Header
        titulo="Alertas en Riesgo"
        subtitulo="Alumnos que requieren atención por su nivel de vulnerabilidad académica (Riesgo Alto y Medio)."
      />

      <div className="pagina">
        <section className="resumen">
          <ResumenCard
            tipo="alto"
            icono={<TriangleAlert size={30} />}
            numero={contar('alto')}
            titulo="Riesgo alto"
            descripcion="Requieren atención inmediata"
          />
          <ResumenCard
            tipo="medio"
            icono={<CircleAlert size={30} />}
            numero={contar('medio')}
            titulo="Riesgo medio"
            descripcion="Seguimiento recomendado"
          />
        </section>

        <section className="filtros">
          <div className="buscador">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar alumno (nombre, matrícula, carrera...)"
              value={filtros.busqueda}
              onChange={(e) => cambiarFiltro({ busqueda: e.target.value })}
            />
          </div>

          <select
            value={filtros.nivel}
            onChange={(e) =>
              cambiarFiltro({
                nivel: e.target.value as 'todos' | 'alto' | 'medio',
              })
            }
          >
            <option value="todos">Todos los riesgos (Alto y Medio)</option>
            <option value="alto">Solo Riesgo alto</option>
            <option value="medio">Solo Riesgo medio</option>
          </select>

          <select
            value={filtros.carrera}
            onChange={(e) => cambiarFiltro({ carrera: e.target.value })}
          >
            <option value="todas">Todas las carreras</option>
            {carreras.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filtros.semestre}
            onChange={(e) => cambiarFiltro({ semestre: e.target.value })}
          >
            <option value="todos">Todos los cuatrimestres</option>
            {semestres.map((s) => (
              <option key={s} value={String(s)}>
                Cuatrimestre {s}°
              </option>
            ))}
          </select>

          {(filtros.busqueda ||
            filtros.nivel !== 'todos' ||
            filtros.carrera !== 'todas' ||
            filtros.semestre !== 'todos') && (
            <button className="btn-limpiar" onClick={limpiarFiltros}>
              <X size={16} /> Limpiar filtros
            </button>
          )}

          <button
            className="btn-limpiar"
            onClick={cargarDatos}
            disabled={actualizando}
            style={{ marginLeft: 'auto' }}
          >
            <RefreshCw size={16} className={actualizando ? 'spin' : ''} />
            {actualizando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </section>

        <section className="lista">
          {errorMsg ? (
            <div
              style={{
                padding: '16px',
                color: '#991b1b',
                backgroundColor: '#fee2e2',
                borderRadius: '8px',
              }}
            >
              {errorMsg}
            </div>
          ) : filtrados.length === 0 ? (
            <p className="sin-resultados">
              No se encontraron alumnos con riesgo alto o medio.
            </p>
          ) : (
            filtrados.map((est) => {
              if (!est) return null;

              const idEstudiante = est.id_estudiante ?? (est as any).id ?? Math.random();

              const alumnoAdaptado = {
                id: idEstudiante,
                nombre: est.nombre_completo || (est as any).nombre || 'Sin nombre',
                matricula: est.matricula || 'N/A',
                carrera: est.carrera || 'N/A',
                semestre: est.cuatrimestre ?? (est as any).semestre ?? 1,
                cuatrimestre: est.cuatrimestre ?? (est as any).semestre ?? 1,
                promedio: typeof est.promedio === 'number' ? est.promedio : 0,
                asistencia: typeof est.asistencia === 'number' ? est.asistencia : 0,
                reprobadas: est.materias_reprobadas?.length || (est as any).reprobadas || 0,
                riesgo: (est.riesgo || 'medio').toLowerCase() as NivelRiesgo,
                probabilidad: typeof est.probabilidad === 'number' ? est.probabilidad : 0,
                materias_reprobadas: est.materias_reprobadas || [],
              };

              return (
                <AlumnoCard
                  key={idEstudiante}
                  alumno={alumnoAdaptado}
                  onReevaluar={() => handleReevaluar(idEstudiante)}
                  procesando={procesandoId === idEstudiante}
                />
              );
            })
          )}
        </section>
      </div>
    </>
  );
}
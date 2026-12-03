import { useEffect, useState } from 'react';
import { GraduationCap, Percent, CircleAlert, ChevronDown } from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../auth/useAuth';
import { obtenerToken } from '../auth/token';
import type { NivelRiesgo } from '../types';
import '../styles/alumno.css';

const API = 'http://127.0.0.1:8000';

interface MateriaReprobada {
  nombre: string;
  cuatrimestre?: number | null;
  calificacion: number;
}

// Lo que responde GET /api/alumno/mi-semaforo
interface DatosAlumno {
  matricula: string;
  nombre: string;
  carrera: string;
  cuatrimestre: number | null;
  riesgo: NivelRiesgo | null;
  promedio: number | null;
  asistencia: number | null;
  reprobadas: number;
  materias_reprobadas: MateriaReprobada[];
  factores: string[];
}

const contenido: Record<
  NivelRiesgo,
  { etiqueta: string; titulo: string; texto: string; consejos: string[] }
> = {
  bajo: {
    etiqueta: 'Verde',
    titulo: '¡Vas muy bien!',
    texto:
      'Tus indicadores están en buen camino. Sigue con tu constancia y tu esfuerzo.',
    consejos: [
      'Mantén tu asistencia y entrega tus trabajos a tiempo.',
      'Si tienes dudas en alguna materia, resuélvelas pronto con tu docente.',
      'Ayuda a un compañero: explicar lo que sabes también te ayuda a aprender.',
    ],
  },
  medio: {
    etiqueta: 'Amarillo',
    titulo: 'Hay algunos puntos que cuidar',
    texto:
      'Vamos a darte seguimiento. Con un poco de apoyo puedes mejorar tus resultados.',
    consejos: [
      'Platica con tu tutor para revisar cómo mejorar tu asistencia y tus calificaciones.',
      'Organiza un calendario con las entregas de tus materias.',
      'Pide asesoría en las materias que más se te dificulten.',
    ],
  },
  alto: {
    etiqueta: 'Rojo',
    titulo: 'Queremos apoyarte',
    texto:
      'Notamos que podrías necesitar ayuda en este momento. No tienes que resolverlo solo: hay personas listas para acompañarte.',
    consejos: [
      'Acércate con tu tutor o con el área de trabajo social lo antes posible.',
      'Cuéntales cómo te sientes y qué dificultades has tenido.',
      'Revisa con ellos un plan para ponerte al corriente en tus materias.',
    ],
  },
};

const orden: NivelRiesgo[] = ['alto', 'medio', 'bajo'];

// Cuando el alumno todavía no tiene una predicción
const sinEvaluar = {
  titulo: 'Aún no tenemos tu evaluación',
  texto:
    'El sistema todavía no ha analizado tus datos. Cuando lo haga, aquí verás tu semáforo.',
  consejos: [
    'Mientras tanto, mantén tu asistencia y entrega tus trabajos a tiempo.',
    'Si tienes dudas, acércate con tu tutor.',
  ],
};

export default function MiSemaforo() {
  const { cerrarSesion } = useAuth();
  const [alumno, setAlumno] = useState<DatosAlumno | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [verReprobadas, setVerReprobadas] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API}/api/alumno/mi-semaforo`, {
          headers: { Authorization: `Bearer ${obtenerToken() ?? ''}` },
          signal: control.signal,
        });
        if (res.status === 401) {
          cerrarSesion(); // sesión vencida: vuelve al login
          return;
        }
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(
            typeof d.detail === 'string' ? d.detail : 'Error al cargar tus datos'
          );
        }
        setAlumno((await res.json()) as DatosAlumno);
        setError('');
      } catch (e) {
        if (control.signal.aborted) return;
        setError(
          e instanceof Error ? e.message : 'No se pudieron cargar tus datos.'
        );
      } finally {
        if (!control.signal.aborted) setCargando(false);
      }
    })();
    return () => control.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (cargando || error || !alumno) {
    return (
      <>
        <Header
          titulo="Mi semáforo"
          subtitulo="Consulta cómo vas en tus estudios."
        />
        <div className="pagina">
          <p className="ms-vacio">
            {cargando
              ? 'Cargando tus datos...'
              : error ||
                'No pudimos encontrar tus datos. Cierra sesión e inicia de nuevo.'}
          </p>
        </div>
      </>
    );
  }

  const info = alumno.riesgo ? contenido[alumno.riesgo] : sinEvaluar;
  const palabras = alumno.nombre.split(' ');
  const iniciales = palabras
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <>
      <Header
        titulo="Mi semáforo"
        subtitulo="Consulta cómo vas en tus estudios y qué puedes hacer para seguir adelante."
      />

      <div className="pagina">
        <section className="ms-saludo">
          <div className="ms-avatar">{iniciales}</div>
          <div>
            <h2>Hola, {palabras[0]}</h2>
            <p>{alumno.carrera}</p>
            <p>
              Matrícula {alumno.matricula}
              {alumno.cuatrimestre != null &&
                ` · Cuatrimestre ${alumno.cuatrimestre}°`}
            </p>
          </div>
        </section>

        <div className="ms-fila">
          <section className={`ms-semaforo ${alumno.riesgo ?? ''}`}>
            <div className="ms-luces" aria-hidden="true">
              {orden.map((n) => (
                <span
                  key={n}
                  className={`ms-luz ${n} ${alumno.riesgo === n ? 'encendida' : ''}`}
                />
              ))}
            </div>
            <div>
              {alumno.riesgo && (
                <p className="ms-nivel">
                  Nivel {contenido[alumno.riesgo].etiqueta}
                </p>
              )}
              <h2>{info.titulo}</h2>
              <p className="ms-texto">{info.texto}</p>
            </div>
          </section>

          <section className="ms-panel">
            <h3>Mis indicadores</h3>
            <ul className="ms-indicadores">
              <li>
                <span className="ms-ind-icono">
                  <GraduationCap size={22} />
                </span>
                <span>Promedio</span>
                <strong>
                  {alumno.promedio != null ? alumno.promedio.toFixed(1) : '—'}
                </strong>
              </li>
              <li>
                <span className="ms-ind-icono">
                  <Percent size={22} />
                </span>
                <span>Asistencia</span>
                <strong>
                  {alumno.asistencia != null ? `${alumno.asistencia}%` : '—'}
                </strong>
              </li>
              {alumno.materias_reprobadas.length > 0 ? (
                <li className="ms-ind-desplegable">
                  <button
                    type="button"
                    className="ms-ind-boton"
                    onClick={() => setVerReprobadas(!verReprobadas)}
                    aria-expanded={verReprobadas}
                    aria-controls="ms-reprobadas"
                  >
                    <span className="ms-ind-icono">
                      <CircleAlert size={22} />
                    </span>
                    <span className="ms-ind-texto">
                      Materias reprobadas
                      <small>
                        {verReprobadas
                          ? 'Toca para ocultar'
                          : 'Toca para ver cuáles son'}
                      </small>
                    </span>
                    <strong>{alumno.reprobadas}</strong>
                    <ChevronDown
                      size={18}
                      className={`ms-flecha ${verReprobadas ? 'abierta' : ''}`}
                    />
                  </button>

                  {verReprobadas && (
                    <div id="ms-reprobadas" className="ms-reprobadas">
                      {alumno.materias_reprobadas.map((m) => (
                        <div key={m.nombre} className="ms-reprobada">
                          <span>
                            {m.nombre}
                            {m.cuatrimestre != null && (
                              <small>{m.cuatrimestre}° cuatrimestre</small>
                            )}
                          </span>
                          <div className="ms-calif">
                            <strong>{m.calificacion.toFixed(1)}</strong>
                            <small>calificación</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              ) : (
                <li>
                  <span className="ms-ind-icono">
                    <CircleAlert size={22} />
                  </span>
                  <span>Materias reprobadas</span>
                  <strong>{alumno.reprobadas}</strong>
                </li>
              )}
            </ul>
          </section>
        </div>

        <div className="ms-fila dos">
          <section className="ms-panel">
            <h3>Lo que notamos en tu seguimiento</h3>
            {alumno.factores.length > 0 ? (
              <ul className={`ms-lista ${alumno.riesgo ?? ''}`}>
                {alumno.factores.map((factor) => (
                  <li key={factor}>{factor}</li>
                ))}
              </ul>
            ) : (
              <p className="ms-texto">
                Por ahora no hay observaciones para mostrar.
              </p>
            )}
          </section>

          <section className="ms-panel">
            <h3>Qué puedes hacer</h3>
            <ul className="ms-lista">
              {info.consejos.map((consejo) => (
                <li key={consejo}>{consejo}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

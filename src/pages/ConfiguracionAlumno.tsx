import { useEffect, useState } from 'react';
import { User, Info } from 'lucide-react';
import Header from '../components/Header';
import PanelConfig from '../components/configuracion/PanelConfig';
import CuentaSeguridad from '../components/configuracion/CuentaSeguridad';
import CambiarClaveAlumno from '../components/configuracion/CambiarClaveAlumno';
import { useAuth } from '../auth/useAuth';
import { obtenerToken } from '../auth/token';
import '../styles/configuracion.css';
import '../styles/alumno.css';

const API = 'http://127.0.0.1:8000';

// Lo que responde GET /api/alumno/mis-datos
interface DatosAlumno {
  nombre: string;
  matricula: string;
  cuatrimestre: number | null;
  carrera: string;
}

export default function ConfiguracionAlumno() {
  const { cerrarSesion } = useAuth();
  const [alumno, setAlumno] = useState<DatosAlumno | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const control = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API}/api/alumno/mis-datos`, {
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

  return (
    <>
      <Header
        titulo="Configuración"
        subtitulo="Consulta tus datos y administra tu sesión."
      />

      <div className="pagina">
        <div className="cf-layout">
          <div className="cf-col">
            <PanelConfig
              icono={<User size={20} />}
              titulo="Mis datos"
              descripcion="Información registrada en la universidad."
            >
              <div className="cf-campos">
                <div className="cf-campo ancho">
                  <label htmlFor="al-nombre">Nombre</label>
                  <input
                    id="al-nombre"
                    type="text"
                    readOnly
                    value={alumno?.nombre ?? ''}
                  />
                </div>

                <div className="cf-campo">
                  <label htmlFor="al-matricula">Matrícula</label>
                  <input
                    id="al-matricula"
                    type="text"
                    readOnly
                    value={alumno?.matricula ?? ''}
                  />
                </div>

                <div className="cf-campo">
                  <label htmlFor="al-cuatri">Cuatrimestre</label>
                  <input
                    id="al-cuatri"
                    type="text"
                    readOnly
                    value={alumno?.cuatrimestre != null ? `${alumno.cuatrimestre}°` : ''}
                  />
                </div>

                <div className="cf-campo ancho">
                  <label htmlFor="al-carrera">Carrera</label>
                  <input
                    id="al-carrera"
                    type="text"
                    readOnly
                    value={alumno?.carrera ?? ''}
                  />
                </div>
              </div>

              {cargando && <p>Cargando tus datos...</p>}
              {error && <p style={{ color: '#c0392b' }}>{error}</p>}

              <div className="cf-nota">
                <Info size={18} />
                <p>
                  Si algún dato no es correcto, acércate con tu tutor para que
                  lo corrijan.
                </p>
              </div>
            </PanelConfig>
          </div>

          <div className="cf-col">
            <CambiarClaveAlumno />
            <CuentaSeguridad mostrarContrasena={false} />
          </div>
        </div>
      </div>
    </>
  );
}

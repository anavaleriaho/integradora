import { useState } from 'react';
import type { FormEvent } from 'react';
import { Lock, Check } from 'lucide-react';
import PanelConfig from './PanelConfig';
import { useAuth } from '../../auth/useAuth';
import { obtenerToken } from '../../auth/token';
import { LARGO_MINIMO } from '../../auth/apiAlumno';

const API = 'http://127.0.0.1:8000';

export default function CambiarClaveAlumno() {
  const { cerrarSesion } = useAuth();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState('');

  const cambiar = (poner: (v: string) => void, valor: string) => {
    poner(valor);
    setGuardado(false);
    setError('');
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setGuardado(false);

    if (!actual) {
      setError('Escribe tu contraseña actual.');
      return;
    }
    if (nueva.length < LARGO_MINIMO) {
      setError(`La nueva contraseña debe tener al menos ${LARGO_MINIMO} caracteres.`);
      return;
    }
    if (nueva !== confirmar) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }
    if (nueva === actual) {
      setError('La nueva contraseña debe ser distinta a la actual.');
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch(`${API}/api/alumno/cambiar-clave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${obtenerToken() ?? ''}`,
        },
        body: JSON.stringify({ clave_actual: actual, clave_nueva: nueva }),
      });
      if (res.status === 401) {
        cerrarSesion(); // la sesión venció: vuelve al login
        return;
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(
          typeof d.detail === 'string'
            ? d.detail
            : 'No se pudo cambiar la contraseña.'
        );
        return;
      }
      setActual('');
      setNueva('');
      setConfirmar('');
      setGuardado(true);
    } catch {
      setError('No hay conexión con el servidor.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <PanelConfig
      icono={<Lock size={20} />}
      titulo="Cambiar contraseña"
      descripcion="Es lo único que puedes modificar. Necesitas tu contraseña actual."
    >
      <form onSubmit={guardar} noValidate>
        <div className="cf-campos">
          <div className="cf-campo ancho">
            <label htmlFor="al-clave-actual">Contraseña actual</label>
            <input
              id="al-clave-actual"
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(e) => cambiar(setActual, e.target.value)}
            />
          </div>

          <div className="cf-campo ancho">
            <label htmlFor="al-clave-nueva">Nueva contraseña</label>
            <input
              id="al-clave-nueva"
              type="password"
              autoComplete="new-password"
              placeholder={`Mínimo ${LARGO_MINIMO} caracteres`}
              value={nueva}
              onChange={(e) => cambiar(setNueva, e.target.value)}
            />
          </div>

          <div className="cf-campo ancho">
            <label htmlFor="al-clave-confirmar">Confirma la nueva contraseña</label>
            <input
              id="al-clave-confirmar"
              type="password"
              autoComplete="new-password"
              value={confirmar}
              onChange={(e) => cambiar(setConfirmar, e.target.value)}
            />
          </div>
        </div>

        <div className="cf-acciones">
          <button type="submit" className="cf-btn" disabled={guardando}>
            {guardando ? 'Guardando...' : 'Cambiar contraseña'}
          </button>
          {guardado && (
            <span className="cf-ok">
              <Check size={16} />
              Contraseña actualizada
            </span>
          )}
          {error && <span style={{ color: '#c0392b' }}>{error}</span>}
        </div>
      </form>
    </PanelConfig>
  );
}

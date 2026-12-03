import { useEffect, useState } from 'react';
import { User, Check } from 'lucide-react';
import PanelConfig from './PanelConfig';
import { useAuth } from '../../auth/useAuth';

const API = 'http://127.0.0.1:8000';

export default function PerfilUsuario() {
  const { usuario } = useAuth();
  const idUsuario = usuario?.id_usuario;

  const [nombre, setNombre] = useState('');
  const [cargo, setCargo] = useState('');
  const [correo, setCorreo] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!idUsuario) return;
    setCargando(true);
    fetch(`${API}/api/usuarios/${idUsuario}/perfil`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).detail ?? 'Error al cargar');
        return res.json();
      })
      .then((d) => {
        setNombre(d.nombre);
        setCargo(d.cargo);
        setCorreo(d.correo);
        setError('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, [idUsuario]);

  const cambiar = (poner: (v: string) => void, valor: string) => {
    poner(valor);
    setGuardado(false);
  };

  const guardar = async () => {
    if (!nombre.trim()) {
      setError('El nombre no puede estar vacío.');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      const res = await fetch(`${API}/api/usuarios/${idUsuario}/perfil`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        // El cargo viene del rol en la base y no se edita desde aquí
        body: JSON.stringify({ nombre, correo }),
      });
      if (!res.ok) throw new Error((await res.json()).detail ?? 'Error al guardar');
      setGuardado(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <PanelConfig
      icono={<User size={20} />}
      titulo="Perfil de usuario"
      descripcion="Datos de la persona que usa el sistema."
    >
      <div className="cf-campos">
        <div className="cf-campo">
          <label htmlFor="cf-nombre">Nombre</label>
          <input
            id="cf-nombre"
            type="text"
            value={nombre}
            disabled={cargando}
            onChange={(e) => cambiar(setNombre, e.target.value)}
          />
        </div>

        <div className="cf-campo">
          <label htmlFor="cf-cargo">Cargo</label>
          <input id="cf-cargo" type="text" value={cargo} readOnly disabled />
        </div>

        <div className="cf-campo ancho">
          <label htmlFor="cf-correo">Correo electrónico</label>
          <input
            id="cf-correo"
            type="email"
            placeholder="correo@institucion.edu"
            value={correo}
            disabled={cargando}
            onChange={(e) => cambiar(setCorreo, e.target.value)}
          />
        </div>
      </div>

      <div className="cf-acciones">
        <button className="cf-btn" onClick={guardar} disabled={cargando || guardando}>
          {guardando ? 'Guardando...' : 'Guardar cambios'}
        </button>
        {guardado && (
          <span className="cf-ok">
            <Check size={16} />
            Cambios guardados
          </span>
        )}
        {error && <span style={{ color: '#c0392b' }}>{error}</span>}
      </div>
    </PanelConfig>
  );
}

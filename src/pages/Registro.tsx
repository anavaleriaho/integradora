import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { User, Mail, Lock, KeyRound, TriangleAlert } from 'lucide-react';
import '../styles/login.css';

const API = 'http://127.0.0.1:8000';

export default function Registro() {
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [listo, setListo] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nombre.trim() || !usuario.trim() || !correo.trim() || !contrasena || !codigo) {
      setError('Completa todos los campos.');
      return;
    }
    if (contrasena.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (contrasena !== confirmar) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      const res = await fetch(`${API}/api/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, usuario, correo, contrasena, codigo }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(
          typeof d.detail === 'string'
            ? d.detail
            : 'Revisa los datos del formulario.'
        );
        return;
      }
      setListo(true);
    } catch {
      setError('No hay conexión con el servidor.');
    } finally {
      setCargando(false);
    }
  };

  const campo = (
    id: string,
    etiqueta: string,
    icono: ReactNode,
    valor: string,
    poner: (v: string) => void,
    tipo = 'text',
    autoComplete = 'off'
  ) => (
    <>
      <label className="lg-etiqueta" htmlFor={id}>
        {etiqueta}
      </label>
      <div className="lg-campo">
        {icono}
        <input
          id={id}
          type={tipo}
          value={valor}
          autoComplete={autoComplete}
          onChange={(e) => poner(e.target.value)}
        />
      </div>
    </>
  );

  return (
    <div className="lg-pagina">
      <section className="lg-zona" style={{ gridColumn: '1 / -1' }}>
        <form className="lg-tarjeta" onSubmit={enviar} noValidate>
          {listo ? (
            <>
              <h2>Cuenta creada</h2>
              <p className="lg-sub">
                Ya puedes iniciar sesión con tu correo y contraseña.
              </p>
              <Link to="/login" className="lg-btn" style={{ textAlign: 'center' }}>
                Ir a iniciar sesión
              </Link>
            </>
          ) : (
            <>
              <h2>Crear cuenta</h2>
              <p className="lg-sub">
                Registro para personal docente. Necesitas el código de invitación.
              </p>

              {campo('rg-nombre', 'Nombre completo', <User size={18} />, nombre, setNombre, 'text', 'name')}
              {campo('rg-usuario', 'Usuario', <User size={18} />, usuario, setUsuario, 'text', 'username')}
              {campo('rg-correo', 'Correo electrónico', <Mail size={18} />, correo, setCorreo, 'email', 'email')}
              {campo('rg-clave', 'Contraseña', <Lock size={18} />, contrasena, setContrasena, 'password', 'new-password')}
              {campo('rg-confirmar', 'Confirma tu contraseña', <Lock size={18} />, confirmar, setConfirmar, 'password', 'new-password')}
              {campo('rg-codigo', 'Código de invitación', <KeyRound size={18} />, codigo, setCodigo, 'password')}

              {error && (
                <div className="lg-error" role="alert">
                  <TriangleAlert size={16} />
                  {error}
                </div>
              )}

              <button type="submit" className="lg-btn" disabled={cargando}>
                {cargando ? 'Creando...' : 'Crear cuenta'}
              </button>
              <p className="lg-ayuda">
                ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
              </p>
            </>
          )}
        </form>
      </section>
    </div>
  );
}

import { useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext } from './useAuth';
import type { Usuario } from './useAuth';
import { guardarToken, obtenerToken } from './token';

const API = 'http://127.0.0.1:8000';
const CLAVE = 'proedu-sesion';

function guardar(valor: string | null) {
  try {
    if (valor) sessionStorage.setItem(CLAVE, valor);
    else sessionStorage.removeItem(CLAVE);
  } catch {
    // sin almacenamiento disponible, la sesión dura mientras no se recargue
  }
}

function leerSesion(): Usuario | null {
  try {
    const texto = sessionStorage.getItem(CLAVE);
    if (!texto) return null;

    const datos = JSON.parse(texto) as Partial<Usuario>;

    if (datos.rol === 'personal' && typeof datos.id_usuario === 'number') {
      return datos as Usuario;
    }
    // El alumno solo conserva la sesión si todavía tiene su token
    if (datos.rol === 'alumno' && datos.matricula && obtenerToken()) {
      return datos as Usuario;
    }
    return null;
  } catch {
    return null;
  }
}

interface Props {
  children: ReactNode;
}

export default function AuthProvider({ children }: Props) {
  const [usuario, setUsuario] = useState<Usuario | null>(leerSesion);

  const iniciarSesion = async (
    correo: string,
    contrasena: string
  ): Promise<boolean> => {
    try {
      const res = await fetch(`${API}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identificador: correo.trim(), contrasena }),
      });
      if (!res.ok) return false;

      // Se fuerza el rol 'personal' para no depender de lo que mande el backend
      const datos = (await res.json()) as Omit<Usuario, 'rol'>;
      const u: Usuario = { ...datos, rol: 'personal' };
      setUsuario(u);
      guardar(JSON.stringify(u));
      guardarToken(null);
      return true;
    } catch {
      return false;
    }
  };

  const iniciarSesionAlumno = (u: Usuario, token: string) => {
    setUsuario(u);
    guardar(JSON.stringify(u));
    guardarToken(token);
  };

  const cerrarSesion = () => {
    setUsuario(null);
    guardar(null);
    guardarToken(null);
  };

  return (
    <AuthContext.Provider
      value={{ usuario, iniciarSesion, iniciarSesionAlumno, cerrarSesion }}
    >
      {children}
    </AuthContext.Provider>
  );
}

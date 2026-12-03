import type { Usuario } from './useAuth';

const API = 'http://127.0.0.1:8000';
export const LARGO_MINIMO = 6;

export interface EstadoAlumno {
  nombre: string;
  tiene_clave: boolean;
}

export type Resultado =
  | { ok: true; usuario: Usuario; token: string }
  | { ok: false; mensaje: string };

const post = (ruta: string, cuerpo: object) =>
  fetch(`${API}${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });

async function aResultado(res: Response): Promise<Resultado> {
  if (res.ok) {
    const d = await res.json();
    return { ok: true, usuario: d.usuario as Usuario, token: d.token as string };
  }
  const d = await res.json().catch(() => ({}));
  return {
    ok: false,
    mensaje:
      typeof d.detail === 'string'
        ? d.detail
        : 'No se pudo completar la solicitud.',
  };
}

// Devuelve null si la matrícula no existe; lanza error si no hay conexión
export async function estadoAlumno(
  matricula: string
): Promise<EstadoAlumno | null> {
  const res = await post('/api/alumno/estado', { matricula });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('estado');
  return res.json();
}

export async function crearClaveAlumno(
  matricula: string,
  clave: string
): Promise<Resultado> {
  try {
    return await aResultado(
      await post('/api/alumno/crear-clave', { matricula, clave })
    );
  } catch {
    return { ok: false, mensaje: 'No hay conexión con el servidor.' };
  }
}

export async function loginAlumno(
  matricula: string,
  clave: string
): Promise<Resultado> {
  try {
    return await aResultado(
      await post('/api/alumno/login', { matricula, clave })
    );
  } catch {
    return { ok: false, mensaje: 'No hay conexión con el servidor.' };
  }
}

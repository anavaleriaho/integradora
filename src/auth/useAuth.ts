import { createContext, useContext } from 'react';

export interface Usuario {
  rol: 'personal' | 'alumno';
  id_usuario: number;
  nombre: string;
  cargo: string;
  correo: string;
  matricula?: string;
}

export interface AuthContextValue {
  usuario: Usuario | null;
  iniciarSesion: (correo: string, contrasena: string) => Promise<boolean>;
  iniciarSesionAlumno: (usuario: Usuario, token: string) => void;
  cerrarSesion: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return contexto;
}
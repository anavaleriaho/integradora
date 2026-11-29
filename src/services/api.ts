const API_URL = "http://127.0.0.1:8000/api";

export interface MateriaReprobada {
  nombre: string;
  calificacion: number;
  cuatrimestre?: number;
}

export interface EstudianteAPI {
  id_estudiante: number;
  matricula: string;
  nombre_completo: string;
  carrera: string;
  grupo: string;
  riesgo: "bajo" | "medio" | "alto" | "sin evaluar";
  probabilidad: number;
  promedio?: number;
  asistencia?: number;
  materias_reprobadas?: MateriaReprobada[];
}

export type Estudiante = EstudianteAPI;

export interface PrediccionResponse {
  id_prediccion: number;
  id_estudiante: number;
  promedio_calculado: number;
  asistencia_calculada: number;
  reprobadas_calculadas: number;
  riesgo: "bajo" | "medio" | "alto";
  probabilidad: number;
  clase_predicha: number;
}
export interface AnalisisEstudiante {
  id_estudiante: number;
  matricula: string;
  nombre_completo: string;
  carrera: string;
  promedio: number;
  asistencia: number;
  reprobadas: number;
  riesgo: "bajo" | "medio" | "alto" | "sin evaluar";
  probabilidad: number;
}

export const getEstudiantes = async (): Promise<EstudianteAPI[]> => {
  try {
    const response = await fetch(`${API_URL}/estudiantes`);
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("Error al obtener lista de estudiantes:", err);
    return [];
  }
};

export const getDetalleEstudiante = async (id: number): Promise<EstudianteAPI | null> => {
  try {
    const response = await fetch(`${API_URL}/estudiantes/${id}/detalle`);
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    console.error("Error al consultar detalle en BD:", err);
    return null;
  }
};

export const actualizarEstudianteAPI = async (id: number, datos: { nombre_completo: string; matricula: string }) => {
  const response = await fetch(`${API_URL}/estudiantes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (!response.ok) throw new Error("Error al actualizar el estudiante en PostgreSQL");
  return await response.json();
};

export const eliminarEstudianteAPI = async (id: number) => {
  const response = await fetch(`${API_URL}/estudiantes/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Error al eliminar el estudiante en PostgreSQL");
  return await response.json();
};



export const predecirRiesgo = async (idEstudiante: number): Promise<PrediccionResponse> => {
  const response = await fetch(`${API_URL}/predict/${idEstudiante}`);
  if (!response.ok) {
    throw new Error(`Error al predecir el riesgo para el estudiante ${idEstudiante}`);
  }
  return await response.json();
};
export const getAnalisisEstudiante = async (idEstudiante: number): Promise<AnalisisEstudiante> => {
  const response = await fetch(`${API_URL}/predict/${idEstudiante}`);
  if (!response.ok) {
    throw new Error(`Error al analizar al estudiante ${idEstudiante}`);
  }
  return await response.json();
};
export interface PuntoEvolucion {
  fecha: string;
  alto: number;
  medio: number;
  bajo: number;
}

export interface PatronesIA {
  alumnos_riesgo_aumento: number;
  alumnos_baja_asistencia: number;
  alumnos_estables: number;
  ultima_actualizacion: string;
}

// Obtener datos de la gráfica de evolución de 7 días
export const getEvolucionRiesgo = async (): Promise<PuntoEvolucion[]> => {
  const response = await fetch(`${API_URL}/analisis/evolucion`);
  if (!response.ok) throw new Error("Error al obtener la evolución del riesgo");
  return await response.json();
};

// Obtener patrones detectados dinámicos
export const getPatronesDetectados = async (): Promise<PatronesIA> => {
  const response = await fetch(`${API_URL}/analisis/patrones`);
  if (!response.ok) throw new Error("Error al obtener patrones detectados");
  return await response.json();
};
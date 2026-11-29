import { alumnos as alumnosEstaticos, type Alumno } from '../data/alumnos';

export interface FiltrosReporte {
  carrera: string;
  grupo: string;
  cuatrimestre: string;
}

export function construirReporte(
  usuario: { nombre?: string; email?: string } | null,
  filtros: FiltrosReporte,
  alumnosPersonalizados?: Alumno[]
) {
  const alumnos = alumnosPersonalizados ?? alumnosEstaticos;

  const fecha = new Date();
  const fechaTexto = fecha.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const horaTexto = fecha.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const totalAlumnos = alumnos.length;
  const sumaPromedios = alumnos.reduce((acc, a) => acc + (a.promedio || 0), 0);
  const promedioGeneral = totalAlumnos > 0 ? Number((sumaPromedios / totalAlumnos).toFixed(1)) : 0;

  const sumaAsistencia = alumnos.reduce((acc, a) => acc + (a.asistencia || 0), 0);
  const asistenciaPromedio = totalAlumnos > 0 ? Number((sumaAsistencia / totalAlumnos).toFixed(1)) : 0;

  const totalReprobadas = alumnos.reduce((acc, a) => acc + (a.reprobadas || 0), 0);

  const partesFiltro: string[] = [];
  if (filtros.carrera) partesFiltro.push(filtros.carrera);
  if (filtros.grupo) partesFiltro.push(`Grupo ${filtros.grupo}`);
  if (filtros.cuatrimestre) partesFiltro.push(`${filtros.cuatrimestre}° cuatrimestre`);

  const descripcionFiltro = partesFiltro.length > 0 ? partesFiltro.join(' · ') : 'Todos los alumnos';

  const stamp = fecha.toISOString().slice(0, 10);
  const slugFiltro = filtros.carrera ? `_${filtros.carrera.slice(0, 10).replace(/\s+/g, '_')}` : '_General';
  const nombreArchivo = `Reporte_Academico_${stamp}${slugFiltro}`;

  return {
    titulo: 'Reporte Estadístico Académico',
    subtitulo: 'Sistema de Monitoreo e Inteligencia Artificial',
    fechaGeneracion: `${fechaTexto} a las ${horaTexto}`,
    usuario: usuario?.nombre || usuario?.email || 'Usuario',
    filtrosTexto: descripcionFiltro,
    filtros,
    nombreArchivo,
    resumen: {
      totalAlumnos,
      promedioGeneral,
      asistenciaPromedio,
      totalReprobadas,
    },
    alumnos,
  };
}
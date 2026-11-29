import type { DatosReporte } from './datosReporte';

export function exportarCSV(reporte: DatosReporte): void {
  const lineas: string[] = [];

  lineas.push(`"${reporte.titulo}"`);
  lineas.push(`"Fecha de generación: ${reporte.fechaGeneracion}"`);
  lineas.push(`"Generado por: ${reporte.usuario}"`);
  lineas.push(`"Filtros aplicados: ${reporte.filtrosTexto}"`);
  lineas.push('');

  lineas.push('"--- RESUMEN EJECUTIVO ---"');
  lineas.push(`"Total Alumnos Monitoreados",${reporte.resumen.totalAlumnos}`);
  lineas.push(`"Promedio General",${reporte.resumen.promedioGeneral}`);
  lineas.push(`"Asistencia Promedio (%)",${reporte.resumen.asistenciaPromedio}`);
  lineas.push(`"Materias Reprobadas (Total)",${reporte.resumen.totalReprobadas}`);
  lineas.push(`"Alumnos en Riesgo Alto",${reporte.resumen.riesgoAlto}`);
  lineas.push(`"Alumnos en Riesgo Medio",${reporte.resumen.riesgoMedio}`);
  lineas.push(`"Alumnos en Riesgo Bajo",${reporte.resumen.riesgoBajo}`);
  lineas.push(`"Tasa de Aprobación (%)",${reporte.resumen.tasaAprobacion}`);
  lineas.push('');

  lineas.push('"--- LISTADO DE ESTUDIANTES ---"');
  lineas.push('"ID","Matrícula","Nombre Completo","Carrera","Cuatrimestre/Grupo","Promedio","Asistencia (%)","Materias Reprobadas","Nivel de Riesgo"');

  reporte.alumnos.forEach((a, idx) => {
    const id = a.id ?? idx + 1;
    const mat = `"${a.matricula || ''}"`;
    const nom = `"${(a.nombre || '').replace(/"/g, '""')}"`;
    const car = `"${(a.carrera || '').replace(/"/g, '""')}"`;
    const cuatGrupo = `"${a.semestre ?? 1}° ${a.grupo ? 'Gr. ' + a.grupo : ''}"`;
    const prom = a.promedio ?? 0;
    const asis = a.asistencia ?? 0;
    const rep = a.reprobadas ?? 0;
    const ries = `"${(a.riesgo || 'bajo').toUpperCase()}"`;

    lineas.push(`${id},${mat},${nom},${car},${cuatGrupo},${prom},${asis},${rep},${ries}`);
  });

  const contenidoCSV = '\uFEFF' + lineas.join('\n');
  const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.setAttribute('download', `${reporte.nombreArchivo}.csv`);
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}
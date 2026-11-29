import type { DatosReporte } from './datosReporte';

export function exportarPDF(reporte: DatosReporte): void {
  const ventana = window.open('', '_blank');
  if (!ventana) {
    alert('Por favor autoriza las ventanas emergentes para imprimir o guardar en PDF.');
    return;
  }

  const filasHTML = reporte.alumnos
    .map((a, idx) => {
      const ries = (a.riesgo || 'bajo').toLowerCase();
      const badgeClass = ries === 'alto' ? 'badge-alto' : ries === 'medio' ? 'badge-medio' : 'badge-bajo';
      return `
      <tr>
        <td>${a.id ?? idx + 1}</td>
        <td><strong>${a.matricula || ''}</strong></td>
        <td>${a.nombre || ''}</td>
        <td>${a.carrera || ''}</td>
        <td>${a.semestre ?? 1}° - Grupo ${a.grupo || 'A'}</td>
        <td style="text-align: center;"><strong>${(a.promedio ?? 0).toFixed(1)}</strong></td>
        <td style="text-align: center;">${a.asistencia ?? 0}%</td>
        <td style="text-align: center;">${a.reprobadas ?? 0}</td>
        <td style="text-align: center;"><span class="badge ${badgeClass}">${ries.toUpperCase()}</span></td>
      </tr>
    `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>${reporte.nombreArchivo}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 30px; color: #1e293b; font-size: 13px; }
        .header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
        .header h1 { margin: 0; color: #1e3a8a; font-size: 20px; }
        .header p { margin: 4px 0 0 0; color: #64748b; font-size: 12px; }
        .meta { display: flex; justify-content: space-between; background: #f8fafc; padding: 10px 14px; border-radius: 6px; margin-bottom: 20px; border: 1px solid #e2e8f0; }
        .grid-resumen { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
        .card { background: #ffffff; border: 1px solid #cbd5e1; padding: 10px; border-radius: 6px; text-align: center; }
        .card .num { font-size: 18px; font-weight: bold; color: #2563eb; }
        .card .lbl { font-size: 11px; color: #64748b; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background: #1e40af; color: #ffffff; padding: 8px; text-align: left; font-size: 11px; text-transform: uppercase; }
        td { padding: 8px; border-bottom: 1px solid #e2e8f0; font-size: 11px; }
        .badge { padding: 3px 8px; border-radius: 12px; font-weight: bold; font-size: 10px; color: white; display: inline-block; }
        .badge-alto { background-color: #ef4444; }
        .badge-medio { background-color: #f59e0b; }
        .badge-bajo { background-color: #10b981; }
        @media print {
          body { margin: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${reporte.titulo}</h1>
        <p>${reporte.subtitulo}</p>
      </div>

      <div class="meta">
        <div><strong>Generado por:</strong> ${reporte.usuario}</div>
        <div><strong>Fecha:</strong> ${reporte.fechaGeneracion}</div>
        <div><strong>Filtro:</strong> ${reporte.filtrosTexto}</div>
      </div>

      <div class="grid-resumen">
        <div class="card"><div class="num">${reporte.resumen.totalAlumnos}</div><div class="lbl">Alumnos Monitoreados</div></div>
        <div class="card"><div class="num">${reporte.resumen.promedioGeneral}</div><div class="lbl">Promedio General</div></div>
        <div class="card"><div class="num">${reporte.resumen.asistenciaPromedio}%</div><div class="lbl">Asistencia Promedio</div></div>
        <div class="card"><div class="num" style="color:#ef4444">${reporte.resumen.totalReprobadas}</div><div class="lbl">Materias Reprobadas</div></div>
      </div>

      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Matrícula</th>
            <th>Nombre Completo</th>
            <th>Carrera</th>
            <th>Ubicación</th>
            <th style="text-align: center;">Promedio</th>
            <th style="text-align: center;">Asistencia</th>
            <th style="text-align: center;">Reprobadas</th>
            <th style="text-align: center;">Riesgo IA</th>
          </tr>
        </thead>
        <tbody>
          ${filasHTML}
        </tbody>
      </table>

      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;

  ventana.document.write(html);
  ventana.document.close();
}
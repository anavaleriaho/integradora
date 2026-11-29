import type { DatosReporte } from './datosReporte';

export function exportarExcel(reporte: DatosReporte): void {
  let xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:FontName="Calibri" ss:Size="12" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E40AF" ss:Pattern="Solid"/>
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
  </Style>
  <Style ss:ID="Title">
   <Font ss:FontName="Calibri" ss:Size="16" ss:Bold="1" ss:Color="#1E3A8A"/>
  </Style>
  <Style ss:ID="SubTitle">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Italic="1" ss:Color="#475569"/>
  </Style>
  <Style ss:ID="Bold">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1"/>
  </Style>
  <Style ss:ID="Alto">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#991B1B"/>
   <Interior ss:Color="#FEE2E2" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Medio">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#92400E"/>
   <Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Bajo">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#166534"/>
   <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Reporte Academico">
  <Table>
   <Column ss:Width="50"/>
   <Column ss:Width="100"/>
   <Column ss:Width="200"/>
   <Column ss:Width="220"/>
   <Column ss:Width="110"/>
   <Column ss:Width="80"/>
   <Column ss:Width="90"/>
   <Column ss:Width="110"/>
   <Column ss:Width="100"/>
   
   <Row><Cell ss:StyleID="Title"><Data ss:Type="String">${reporte.titulo}</Data></Cell></Row>
   <Row><Cell ss:StyleID="SubTitle"><Data ss:Type="String">Fecha: ${reporte.fechaGeneracion} | Generado por: ${reporte.usuario}</Data></Cell></Row>
   <Row><Cell ss:StyleID="SubTitle"><Data ss:Type="String">Filtros: ${reporte.filtrosTexto}</Data></Cell></Row>
   <Row></Row>

   <Row><Cell ss:StyleID="Bold"><Data ss:Type="String">RESUMEN EJECUTIVO</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Total Alumnos</Data></Cell><Cell><Data ss:Type="Number">${reporte.resumen.totalAlumnos}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Promedio General</Data></Cell><Cell><Data ss:Type="Number">${reporte.resumen.promedioGeneral}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Asistencia Promedio (%)</Data></Cell><Cell><Data ss:Type="Number">${reporte.resumen.asistenciaPromedio}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Total Reprobadas</Data></Cell><Cell><Data ss:Type="Number">${reporte.resumen.totalReprobadas}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Riesgo Alto / Medio / Bajo</Data></Cell><Cell><Data ss:Type="String">${reporte.resumen.riesgoAlto} / ${reporte.resumen.riesgoMedio} / ${reporte.resumen.riesgoBajo}</Data></Cell></Row>
   <Row></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="Header"><Data ss:Type="String">ID</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Matrícula</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Nombre Completo</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Carrera</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Ubicación</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Promedio</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Asistencia</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Reprobadas</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Riesgo</Data></Cell>
   </Row>`;

  reporte.alumnos.forEach((a, idx) => {
    const id = a.id ?? idx + 1;
    const ries = (a.riesgo || 'bajo').toLowerCase();
    const styleRiesgo = ries === 'alto' ? 'Alto' : ries === 'medio' ? 'Medio' : 'Bajo';

    xml += `
   <Row>
    <Cell><Data ss:Type="Number">${id}</Data></Cell>
    <Cell><Data ss:Type="String">${a.matricula || ''}</Data></Cell>
    <Cell><Data ss:Type="String">${a.nombre || ''}</Data></Cell>
    <Cell><Data ss:Type="String">${a.carrera || ''}</Data></Cell>
    <Cell><Data ss:Type="String">${a.semestre ?? 1}° ${a.grupo ? 'Gr. ' + a.grupo : ''}</Data></Cell>
    <Cell><Data ss:Type="Number">${a.promedio ?? 0}</Data></Cell>
    <Cell><Data ss:Type="String">${a.asistencia ?? 0}%</Data></Cell>
    <Cell><Data ss:Type="Number">${a.reprobadas ?? 0}</Data></Cell>
    <Cell ss:StyleID="${styleRiesgo}"><Data ss:Type="String">${ries.toUpperCase()}</Data></Cell>
   </Row>`;
  });

  xml += `
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.setAttribute('download', `${reporte.nombreArchivo}.xls`);
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}
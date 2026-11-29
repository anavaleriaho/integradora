import React, { useEffect, useState, useMemo } from "react";
import Header from "../components/Header";
import { 
  getEstudiantes, 
  getAnalisisEstudiante, 
  getEvolucionRiesgo, 
  getPatronesDetectados,
  type EstudianteAPI, 
  type AnalisisEstudiante,
  type PuntoEvolucion,
  type PatronesIA
} from "../services/api";
import { 
  Brain, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  GraduationCap, 
  User, 
  Search, 
  TrendingUp, 
  Minus, 
  RotateCcw 
} from "lucide-react";

export default function Analisis() {
  const [estudiantes, setEstudiantes] = useState<EstudianteAPI[]>([]);
  const [idSeleccionado, setIdSeleccionado] = useState<number | null>(null);
  const [analisis, setAnalisis] = useState<AnalisisEstudiante | null>(null);
  const [cargandoLista, setCargandoLista] = useState<boolean>(true);
  const [analizando, setAnalizando] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Estados Dinámicos de Evolución y Patrones
  const [evolucionData, setEvolucionData] = useState<PuntoEvolucion[]>([]);
  const [patronesData, setPatronesData] = useState<PatronesIA | null>(null);

  // Filtros
  const [busqueda, setBusqueda] = useState<string>("");
  const [riesgoFiltro, setRiesgoFiltro] = useState<string>("todos");
  const [carreraFiltro, setCarreraFiltro] = useState<string>("todas");

  // Cargar lista y datos generales
  const cargarModuloAnalisis = async () => {
    try {
      setCargandoLista(true);
      setErrorMsg(null);
      const [listaAlumnos, puntosGrafica, resumenPatrones] = await Promise.all([
        getEstudiantes(),
        getEvolucionRiesgo(),
        getPatronesDetectados()
      ]);

      const lista = listaAlumnos || [];
      setEstudiantes(lista);
      setEvolucionData(puntosGrafica || []);
      setPatronesData(resumenPatrones);

      if (lista.length > 0 && !idSeleccionado) {
        setIdSeleccionado(lista[0].id_estudiante);
      }
    } catch (err) {
      console.error("Error al cargar módulo de análisis:", err);
      setErrorMsg("No se pudo conectar con el backend de FastAPI.");
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    cargarModuloAnalisis();
  }, []);

  const carrerasDisponibles = useMemo(() => {
    return Array.from(new Set(estudiantes.map((e) => e.carrera).filter(Boolean)));
  }, [estudiantes]);

  const estudiantesFiltrados = useMemo(() => {
    return estudiantes.filter((est) => {
      const nombre = (est.nombre_completo || "").toLowerCase();
      const matricula = (est.matricula || "").toLowerCase();
      const carrera = (est.carrera || "").toLowerCase();
      const riesgo = (est.riesgo || "sin evaluar").toLowerCase();

      const coincideBusqueda =
        busqueda.trim() === "" ||
        nombre.includes(busqueda.toLowerCase()) ||
        matricula.includes(busqueda.toLowerCase());

      const coincideRiesgo = riesgoFiltro === "todos" || riesgo === riesgoFiltro.toLowerCase();
      const coincideCarrera = carreraFiltro === "todas" || carrera === carreraFiltro.toLowerCase();

      return coincideBusqueda && coincideRiesgo && coincideCarrera;
    });
  }, [estudiantes, busqueda, riesgoFiltro, carreraFiltro]);

  const ejecutarAnalisis = async (id: number) => {
    try {
      setAnalizando(true);
      setErrorMsg(null);
      const resultado = await getAnalisisEstudiante(id);
      setAnalisis(resultado);
      // Recargar datos evolutivos para reflejar la nueva inferencia
      const [puntos, patrones] = await Promise.all([getEvolucionRiesgo(), getPatronesDetectados()]);
      setEvolucionData(puntos);
      setPatronesData(patrones);
    } catch (err) {
      console.error("Error en inferencia IA:", err);
      setErrorMsg("Error al procesar la predicción del modelo de IA.");
    } finally {
      setAnalizando(false);
    }
  };

  useEffect(() => {
    if (idSeleccionado) {
      ejecutarAnalisis(idSeleccionado);
    }
  }, [idSeleccionado]);

  const formatearNumero = (valor: number | undefined | null, decimales: number = 1): string => {
    if (valor === undefined || valor === null || isNaN(Number(valor))) return "0.0";
    return Number(valor).toFixed(decimales);
  };

  // Cálculo dinámico de puntos SVG para la gráfica
  const maxValor = useMemo(() => {
    if (evolucionData.length === 0) return 5;
    const max = Math.max(...evolucionData.flatMap((d) => [d.alto, d.medio, d.bajo]));
    return max > 0 ? max + 1 : 5;
  }, [evolucionData]);

  const calcularCoords = (puntos: number[], key: "alto" | "medio" | "bajo") => {
    const anchoStep = 340 / Math.max(evolucionData.length - 1, 1);
    return evolucionData.map((d, idx) => {
      const x = 30 + idx * anchoStep;
      const y = 140 - (d[key] / maxValor) * 110;
      return `${x},${y}`;
    });
  };

  return (
    <>
      <Header
        titulo="Análisis IA Predictivo"
        subtitulo="Diagnóstico en tiempo real mediante el modelo Random Forest."
      />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px", fontFamily: "system-ui, sans-serif" }}>
        
        {/* FILTROS Y SELECCIÓN DE ALUMNO */}
        <div style={{ backgroundColor: "#fff", padding: "16px 20px", borderRadius: "12px", border: "1px solid #e2e8f0", marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px", color: "#1e293b", fontWeight: 600 }}>
            <User size={18} color="#2563eb" />
            <span>Filtros Rápidos de Estudiantes</span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
            <div style={{ position: "relative", flex: "1 1 200px" }}>
              <Search size={16} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
              <input
                type="text"
                placeholder="Buscar por nombre o matrícula..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                style={{ width: "100%", padding: "8px 10px 8px 32px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", outline: "none" }}
              />
            </div>

            <select
              value={riesgoFiltro}
              onChange={(e) => setRiesgoFiltro(e.target.value)}
              style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", backgroundColor: "#fff", cursor: "pointer" }}
            >
              <option value="todos">Todos los riesgos</option>
              <option value="alto">Alto riesgo</option>
              <option value="medio">Riesgo medio</option>
              <option value="bajo">Riesgo bajo</option>
            </select>

            <select
              value={carreraFiltro}
              onChange={(e) => setCarreraFiltro(e.target.value)}
              style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "14px", backgroundColor: "#fff", cursor: "pointer" }}
            >
              <option value="todas">Todas las carreras</option>
              {carrerasDisponibles.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={idSeleccionado || ""}
              onChange={(e) => setIdSeleccionado(Number(e.target.value))}
              disabled={cargandoLista || analizando || estudiantesFiltrados.length === 0}
              style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #2563eb", fontWeight: "bold", fontSize: "14px", backgroundColor: "#eff6ff", color: "#1e40af", cursor: "pointer", flex: "1 1 220px" }}
            >
              {estudiantesFiltrados.length === 0 ? (
                <option>No hay coincidencias</option>
              ) : (
                estudiantesFiltrados.map((e) => (
                  <option key={e.id_estudiante} value={e.id_estudiante}>
                    {e.nombre_completo} ({e.matricula})
                  </option>
                ))
              )}
            </select>

            <button
              onClick={() => idSeleccionado && ejecutarAnalisis(idSeleccionado)}
              disabled={analizando || !idSeleccionado}
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "8px", border: "none", backgroundColor: "#2563eb", color: "#fff", fontWeight: 600, cursor: "pointer", fontSize: "14px" }}
            >
              <RefreshCw size={16} className={analizando ? "spin" : ""} />
              {analizando ? "Evaluando..." : "Re-evaluar"}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div style={{ padding: "16px", backgroundColor: "#fee2e2", color: "#991b1b", borderRadius: "8px", marginBottom: "20px" }}>
            {errorMsg}
          </div>
        )}

        {/* TARJETAS PRINCIPALES DE EVALUACIÓN */}
        {analisis && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px", marginBottom: "24px" }}>
            
            {/* Semáforo del Estudiante */}
            <div style={{ backgroundColor: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#64748b" }}>DIAGNÓSTICO DE RIESGO</span>
                <Brain color="#2563eb" size={24} />
              </div>

              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "8px 20px",
                    borderRadius: "20px",
                    color: "#fff",
                    fontWeight: "bold",
                    fontSize: "16px",
                    backgroundColor:
                      (analisis?.riesgo || "").toLowerCase() === "alto"
                        ? "#ef4444"
                        : (analisis?.riesgo || "").toLowerCase() === "medio"
                        ? "#f59e0b"
                        : "#10b981",
                  }}
                >
                  {(analisis?.riesgo || "").toLowerCase() === "alto" && <AlertTriangle size={20} />}
                  {(analisis?.riesgo || "").toLowerCase() === "medio" && <AlertCircle size={20} />}
                  {(analisis?.riesgo || "").toLowerCase() === "bajo" && <CheckCircle2 size={20} />}
                  RIESGO {(analisis?.riesgo || "SIN EVALUAR").toUpperCase()}
                </div>

                <div style={{ marginTop: "20px" }}>
                  <div style={{ fontSize: "36px", fontWeight: "bold", color: "#0f172a" }}>
                    {formatearNumero(analisis?.probabilidad, 1)}%
                  </div>
                  <span style={{ fontSize: "13px", color: "#64748b" }}>Probabilidad estimada de deserción</span>
                </div>
              </div>
            </div>

            {/* Métricas Reales de la BD */}
            <div style={{ backgroundColor: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#64748b" }}>MÉTRICAS DEL ALUMNO</span>
                <GraduationCap color="#2563eb" size={24} />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: "10px", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b", fontSize: "14px" }}>Alumno:</span>
                  <strong style={{ color: "#0f172a", fontSize: "14px" }}>{analisis?.nombre_completo || "Estudiante"}</strong>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: "10px", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b", fontSize: "14px" }}>Carrera:</span>
                  <strong style={{ color: "#0f172a", fontSize: "14px" }}>{analisis?.carrera || "N/A"}</strong>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: "10px", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b", fontSize: "14px" }}>Promedio General:</span>
                  <strong style={{ color: "#2563eb", fontSize: "14px" }}>
                    {formatearNumero(analisis?.promedio, 1)}
                  </strong>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: "10px", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b", fontSize: "14px" }}>Asistencia:</span>
                  <strong style={{ color: "#16a34a", fontSize: "14px" }}>
                    {formatearNumero(analisis?.asistencia, 1)}%
                  </strong>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b", fontSize: "14px" }}>Materias Reprobadas:</span>
                  <strong style={{ color: (analisis?.reprobadas ?? 0) > 0 ? "#dc2626" : "#16a34a", fontSize: "14px" }}>
                    {analisis?.reprobadas ?? 0}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* APARTADOS DINÁMICOS: EVOLUCIÓN Y PATRONES */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "20px" }}>
          
          {/* APARTADO 1: Evolución del Riesgo (DINÁMICO) */}
          <div style={{ backgroundColor: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: 700, color: "#1e3a8a" }}>
              Evolución del riesgo <span style={{ fontSize: "13px", fontWeight: 400, color: "#64748b" }}>(últimos 7 días)</span>
            </h3>

            <div style={{ position: "relative", width: "100%", height: "180px" }}>
              <svg viewBox="0 0 400 160" style={{ width: "100%", height: "100%" }}>
                {/* Rejilla */}
                <line x1="30" y1="30" x2="380" y2="30" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="30" y1="70" x2="380" y2="70" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="30" y1="110" x2="380" y2="110" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="30" y1="140" x2="380" y2="140" stroke="#cbd5e1" strokeWidth="1.5" />

                {/* Trazo Dinámico de Alto Riesgo (Rojo) */}
                {evolucionData.length > 0 && (
                  <polyline
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2.5"
                    points={calcularCoords([], "alto").join(" ")}
                  />
                )}

                {/* Trazo Dinámico de Bajo Riesgo (Verde) */}
                {evolucionData.length > 0 && (
                  <polyline
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth="2.5"
                    points={calcularCoords([], "bajo").join(" ")}
                  />
                )}

                {/* Trazo Dinámico de Medio Riesgo (Amarillo) */}
                {evolucionData.length > 0 && (
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.5"
                    points={calcularCoords([], "medio").join(" ")}
                  />
                )}

                {/* Fechas de Eje X */}
                {evolucionData.map((d, i) => {
                  const step = 340 / Math.max(evolucionData.length - 1, 1);
                  return (
                    <text key={i} x={30 + i * step} y="155" fontSize="10" fill="#64748b" textAnchor="middle">
                      {d.fecha}
                    </text>
                  );
                })}
              </svg>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: "20px", marginTop: "12px", fontSize: "14px", fontWeight: 600 }}>
              <span style={{ color: "#ef4444", display: "flex", alignItems: "center", gap: "6px" }}>● Alto</span>
              <span style={{ color: "#22c55e", display: "flex", alignItems: "center", gap: "6px" }}>● Bajo</span>
              <span style={{ color: "#f59e0b", display: "flex", alignItems: "center", gap: "6px" }}>● Medio</span>
            </div>
          </div>

          {/* APARTADO 2: Nuevos Patrones Detectados (DINÁMICO) */}
          <div style={{ backgroundColor: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#1e3a8a", display: "flex", alignItems: "center", gap: "8px" }}>
                ✨ Nuevos patrones detectados
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b", backgroundColor: "#f1f5f9", padding: "4px 8px", borderRadius: "12px" }}>
                {patronesData?.ultima_actualizacion || "Actualizado"}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Ítem 1: Incremento de Riesgo */}
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", paddingBottom: "12px", borderBottom: "1px solid #f1f5f9" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "#ef4444", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <TrendingUp size={18} />
                </div>
                <div>
                  <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>
                    {patronesData?.alumnos_riesgo_aumento ?? 0} alumnos presentan aumento significativo en riesgo.
                  </strong>
                  <span style={{ fontSize: "13px", color: "#2563eb" }}>Principalmente por baja asistencia y bajo promedio.</span>
                </div>
              </div>

              {/* Ítem 2: Baja Asistencia */}
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", paddingBottom: "12px", borderBottom: "1px solid #f1f5f9" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "#f59e0b", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Minus size={18} />
                </div>
                <div>
                  <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>
                    {patronesData?.alumnos_baja_asistencia ?? 0} alumnos muestran disminución en asistencia.
                  </strong>
                  <span style={{ fontSize: "13px", color: "#2563eb" }}>Puede derivar en bajo rendimiento académico.</span>
                </div>
              </div>

              {/* Ítem 3: Estabilidad */}
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "#10b981", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>
                    {patronesData?.alumnos_estables ?? 0} alumnos mantienen estabilidad en sus indicadores.
                  </strong>
                  <span style={{ fontSize: "13px", color: "#2563eb" }}>No se detectan cambios relevantes.</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
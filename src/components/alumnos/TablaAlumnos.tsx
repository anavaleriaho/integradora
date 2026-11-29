import React, { useEffect, useState } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  EllipsisVertical, 
  Pencil, 
  Trash2, 
  RefreshCw,
  X,
  BookX
} from "lucide-react";
import { 
  predecirRiesgo, 
  getDetalleEstudiante, 
  actualizarEstudianteAPI, 
  eliminarEstudianteAPI, 
  type EstudianteAPI 
} from "../../services/api";

interface TablaAlumnosProps {
  lista: EstudianteAPI[];
  totalFiltrados: number;
  pagina: number;
  totalPaginas: number;
  onPagina: (pagina: number) => void;
  onRecargar: () => void;
}

interface MenuPosicion {
  id: number;
  x: number;
  y: number;
}

const ANCHO_MENU = 180;

const etiquetas: Record<string, { texto: string; color: string }> = {
  bajo: { texto: "BAJO", color: "#10b981" },
  medio: { texto: "MEDIO", color: "#f59e0b" },
  alto: { texto: "ALTO", color: "#ef4444" },
  "sin evaluar": { texto: "SIN EVALUAR", color: "#6b7280" },
};

const fmtNum = (v?: number | null, dec = 1): string => {
  if (v === undefined || v === null || isNaN(Number(v))) return "0.0";
  return Number(v).toFixed(dec);
};

const obtenerIniciales = (nombre?: string): string => {
  if (!nombre) return "ST";
  const partes = nombre.trim().split(" ");
  if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
  return (partes[0][0] + (partes[1]?.[0] || "")).toUpperCase();
};

// MODAL SOBREPESTO
const ModalEmergente: React.FC<{
  titulo: string;
  subtitulo?: string;
  onCerrar: () => void;
  children: React.ReactNode;
  pie?: React.ReactNode;
}> = ({ titulo, subtitulo, onCerrar, children, pie }) => (
  <div
    style={{
      position: "fixed",
      top: 0,
      left: 0,
      width: "100vw",
      height: "100vh",
      backgroundColor: "rgba(15, 23, 42, 0.65)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: "16px",
    }}
    onClick={onCerrar}
  >
    <div
      style={{
        backgroundColor: "#ffffff",
        borderRadius: "16px",
        width: "100%",
        maxWidth: "520px",
        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        overflow: "hidden",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <header
        style={{
          padding: "16px 20px",
          borderBottom: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "#f8fafc",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>{titulo}</h3>
          {subtitulo && <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>{subtitulo}</p>}
        </div>
        <button
          onClick={onCerrar}
          style={{ border: "none", background: "transparent", cursor: "pointer", padding: "4px", color: "#64748b" }}
        >
          <X size={20} />
        </button>
      </header>
      <main style={{ padding: "20px", color: "#334155" }}>{children}</main>
      {pie && (
        <footer
          style={{
            padding: "12px 20px",
            backgroundColor: "#f8fafc",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
          }}
        >
          {pie}
        </footer>
      )}
    </div>
  </div>
);

export function TablaAlumnos({
  lista = [],
  totalFiltrados,
  pagina,
  totalPaginas,
  onPagina,
  onRecargar,
}: TablaAlumnosProps) {
  const [menu, setMenu] = useState<MenuPosicion | null>(null);
  const [alumnoDetalle, setAlumnoDetalle] = useState<EstudianteAPI | null>(null);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [matriculaEditada, setMatriculaEditada] = useState("");
  const [procesandoId, setProcesandoId] = useState<number | null>(null);

  useEffect(() => {
    if (!menu) return;
    const cerrar = () => setMenu(null);
    window.addEventListener("click", cerrar);
    window.addEventListener("resize", cerrar);
    window.addEventListener("scroll", cerrar, true);
    return () => {
      window.removeEventListener("click", cerrar);
      window.removeEventListener("resize", cerrar);
      window.removeEventListener("scroll", cerrar, true);
    };
  }, [menu]);

  const paginas = Array.from({ length: totalPaginas || 1 }, (_, i) => i + 1);
  const alumnoEditar = lista.find((a) => a.id_estudiante === editandoId);
  const alumnoEliminar = lista.find((a) => a.id_estudiante === eliminandoId);
  const alumnoMenu = lista.find((a) => a.id_estudiante === menu?.id);

  const abrirMenuAcciones = (e: React.MouseEvent<HTMLButtonElement>, id: number) => {
    e.stopPropagation();
    if (menu?.id === id) {
      setMenu(null);
      return;
    }
    const caja = e.currentTarget.getBoundingClientRect();
    setMenu({
      id,
      x: Math.max(8, caja.right - ANCHO_MENU),
      y: Math.min(caja.bottom + 4, window.innerHeight - 120),
    });
  };

  const verDetalleBD = async (id: number) => {
    const datosBD = await getDetalleEstudiante(id);
    if (datosBD) {
      setAlumnoDetalle(datosBD);
    } else {
      alert("No se pudo cargar el detalle académico desde PostgreSQL.");
    }
  };

  const handlePredecir = async (id: number) => {
    try {
      setProcesandoId(id);
      await predecirRiesgo(id);
      onRecargar();
    } catch (err) {
      alert("Error al recalcular predicción.");
    } finally {
      setProcesandoId(null);
    }
  };

  const empezarEdicion = (a: EstudianteAPI) => {
    setMenu(null);
    setNombreEditado(a.nombre_completo || "");
    setMatriculaEditada(a.matricula || "");
    setEditandoId(a.id_estudiante);
  };

  const empezarEliminacion = (a: EstudianteAPI) => {
    setMenu(null);
    setEliminandoId(a.id_estudiante);
  };

  const guardarCambiosBD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editandoId) return;
    try {
      await actualizarEstudianteAPI(editandoId, {
        nombre_completo: nombreEditado.trim(),
        matricula: matriculaEditada.trim(),
      });
      setEditandoId(null);
      onRecargar();
    } catch (err) {
      alert("Error al guardar cambios en PostgreSQL.");
    }
  };

  const confirmarEliminacionBD = async () => {
    if (!eliminandoId) return;
    try {
      await eliminarEstudianteAPI(eliminandoId);
      setEliminandoId(null);
      onRecargar();
    } catch (err) {
      alert("Error al eliminar el estudiante en PostgreSQL.");
    }
  };

  return (
    <section style={{ width: "100%" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #f1f5f9", textAlign: "left", color: "#64748b" }}>
              <th style={{ padding: "12px 10px" }}>Matrícula</th>
              <th style={{ padding: "12px 10px" }}>Alumno</th>
              <th style={{ padding: "12px 10px" }}>Carrera</th>
              <th style={{ padding: "12px 10px" }}>Cuatrimestre</th>
              <th style={{ padding: "12px 10px" }}>Grupo</th>
              <th style={{ padding: "12px 10px" }}>Promedio</th>
              <th style={{ padding: "12px 10px" }}>Riesgo</th>
              <th style={{ padding: "12px 10px" }}>Probabilidad</th>
              <th style={{ padding: "12px 10px" }}>Evaluación IA</th>
              <th style={{ padding: "12px 10px" }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: "center", padding: "24px", color: "#94a3b8" }}>
                  No se encontraron alumnos coincidentes en la base de datos.
                </td>
              </tr>
            ) : (
              lista.map((a) => {
                const riesgoClase = (a.riesgo || "sin evaluar").toLowerCase();
                const etiqueta = etiquetas[riesgoClase] || etiquetas["sin evaluar"];

                return (
                  <tr key={a.id_estudiante} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 10px", color: "#64748b" }}>{a.matricula}</td>
                    <td style={{ padding: "12px 10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "50%",
                            backgroundColor: etiqueta.color,
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "12px",
                            fontWeight: "bold",
                          }}
                        >
                          {obtenerIniciales(a.nombre_completo)}
                        </div>
                        <strong>{a.nombre_completo}</strong>
                      </div>
                    </td>
                    <td style={{ padding: "12px 10px" }}>{a.carrera || "N/A"}</td>
                    <td style={{ padding: "12px 10px" }}>{a.cuatrimestre ?? 1}°</td>
                    <td style={{ padding: "12px 10px" }}>Grupo {a.grupo || "A"}</td>
                    <td style={{ padding: "12px 10px", fontWeight: 600 }}>{fmtNum(a.promedio)}</td>
                    <td style={{ padding: "12px 10px" }}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "12px",
                          backgroundColor: etiqueta.color,
                          color: "#fff",
                          fontSize: "12px",
                          fontWeight: "bold",
                        }}
                      >
                        {etiqueta.texto}
                      </span>
                    </td>
                    <td style={{ padding: "12px 10px" }}>{a.probabilidad ? `${a.probabilidad}%` : "0%"}</td>
                    <td style={{ padding: "12px 10px" }}>
                      <button
                        onClick={() => handlePredecir(a.id_estudiante)}
                        disabled={procesandoId === a.id_estudiante}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          backgroundColor: "#fff",
                          cursor: "pointer",
                          fontSize: "13px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <RefreshCw size={14} className={procesandoId === a.id_estudiante ? "spin" : ""} />
                        {procesandoId === a.id_estudiante ? "Analizando..." : "Re-evaluar"}
                      </button>
                    </td>
                    <td style={{ padding: "12px 10px" }}>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button
                          onClick={() => verDetalleBD(a.id_estudiante)}
                          style={{ border: "none", background: "transparent", cursor: "pointer", padding: "4px" }}
                          title="Ver ventana emergente"
                        >
                          <Eye size={18} color="#64748b" />
                        </button>
                        <button
                          onClick={(e) => abrirMenuAcciones(e, a.id_estudiante)}
                          style={{ border: "none", background: "transparent", cursor: "pointer", padding: "4px" }}
                          title="Opciones"
                        >
                          <EllipsisVertical size={18} color="#64748b" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "16px" }}>
        <span style={{ fontSize: "14px", color: "#64748b" }}>
          Mostrando {lista.length} de {totalFiltrados} alumnos
        </span>

        <div style={{ display: "flex", gap: "4px" }}>
          <button
            onClick={() => onPagina(pagina - 1)}
            disabled={pagina <= 1}
            style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: pagina <= 1 ? "not-allowed" : "pointer" }}
          >
            <ChevronLeft size={16} />
          </button>
          {paginas.map((p) => (
            <button
              key={p}
              onClick={() => onPagina(p)}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                backgroundColor: p === pagina ? "#2563eb" : "#fff",
                color: p === pagina ? "#fff" : "#1e293b",
                fontWeight: p === pagina ? "bold" : "normal",
                cursor: "pointer",
              }}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => onPagina(pagina + 1)}
            disabled={pagina >= totalPaginas}
            style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: pagina >= totalPaginas ? "not-allowed" : "pointer" }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Menú Tres Puntos */}
      {menu && alumnoMenu && (
        <div
          style={{
            position: "fixed",
            top: menu.y,
            left: menu.x,
            width: ANCHO_MENU,
            backgroundColor: "#ffffff",
            borderRadius: "8px",
            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
            border: "1px solid #e2e8f0",
            zIndex: 9999,
            padding: "4px 0",
          }}
          role="menu"
        >
          <button
            onClick={() => empezarEdicion(alumnoMenu)}
            style={{ width: "100%", padding: "8px 12px", border: "none", background: "transparent", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#334155" }}
          >
            <Pencil size={15} /> Editar alumno
          </button>
          <button
            onClick={() => empezarEliminacion(alumnoMenu)}
            style={{ width: "100%", padding: "8px 12px", border: "none", background: "transparent", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#dc2626" }}
          >
            <Trash2 size={15} /> Eliminar alumno
          </button>
        </div>
      )}

      {/* Modal 1: Detalle */}
      {alumnoDetalle && (
        <ModalEmergente
          titulo="Desempeño Académico del Alumno"
          subtitulo={alumnoDetalle.nombre_completo}
          onCerrar={() => setAlumnoDetalle(null)}
        >
          <div style={{ backgroundColor: "#f8fafc", padding: "12px 16px", borderRadius: "8px", marginBottom: "16px", border: "1px solid #e2e8f0" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "14px" }}>
              <div><strong>Matrícula:</strong> {alumnoDetalle.matricula}</div>
              <div><strong>Grupo:</strong> {alumnoDetalle.cuatrimestre}° - {alumnoDetalle.grupo}</div>
              <div><strong>Carrera:</strong> {alumnoDetalle.carrera}</div>
              <div><strong>Riesgo IA:</strong> {(alumnoDetalle.riesgo || "sin evaluar").toUpperCase()}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
            <div style={{ flex: 1, backgroundColor: "#eff6ff", border: "1px solid #bfdbfe", padding: "12px", borderRadius: "8px", textAlign: "center" }}>
              <span style={{ fontSize: "12px", color: "#1d4ed8", fontWeight: 600 }}>PROMEDIO GENERAL</span>
              <div style={{ fontSize: "22px", fontWeight: "bold", color: "#1e40af" }}>
                {fmtNum(alumnoDetalle.promedio)}
              </div>
            </div>
            <div style={{ flex: 1, backgroundColor: "#f0fdf4", border: "1px solid #bbf7d0", padding: "12px", borderRadius: "8px", textAlign: "center" }}>
              <span style={{ fontSize: "12px", color: "#15803d", fontWeight: 600 }}>ASISTENCIA</span>
              <div style={{ fontSize: "22px", fontWeight: "bold", color: "#166534" }}>
                {fmtNum(alumnoDetalle.asistencia)}%
              </div>
            </div>
          </div>

          <div>
            <h4 style={{ margin: "0 0 10px 0", fontSize: "15px", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
              <BookX size={18} color="#dc2626" /> Materias Reprobadas (PostgreSQL)
            </h4>
            {!alumnoDetalle.materias_reprobadas || alumnoDetalle.materias_reprobadas.length === 0 ? (
              <p style={{ margin: 0, padding: "12px", backgroundColor: "#f0fdf4", color: "#166534", borderRadius: "6px", fontSize: "13px", border: "1px solid #bbf7d0" }}>
                🟢 Este estudiante no tiene materias reprobadas actualmente.
              </p>
            ) : (
              <div style={{ border: "1px solid #fee2e2", borderRadius: "8px", overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#fef2f2", color: "#991b1b", textAlign: "left" }}>
                      <th style={{ padding: "8px 12px" }}>Materia</th>
                      <th style={{ padding: "8px 12px", textAlign: "right" }}>Calificación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alumnoDetalle.materias_reprobadas.map((mat, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #fee2e2" }}>
                        <td style={{ padding: "8px 12px", fontWeight: 500 }}>{mat.nombre}</td>
                        <td style={{ padding: "8px 12px", textAlign: "right", color: "#dc2626", fontWeight: "bold" }}>
                          {fmtNum(mat.calificacion)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </ModalEmergente>
      )}

      {/* Modal 2: Editar */}
      {alumnoEditar && (
        <ModalEmergente
          titulo="Editar alumno"
          subtitulo="Modificar datos en PostgreSQL"
          onCerrar={() => setEditandoId(null)}
          pie={
            <button
              type="submit"
              form="form-editar-bd"
              style={{ padding: "8px 16px", backgroundColor: "#2563eb", color: "#ffffff", border: "none", borderRadius: "6px", fontWeight: 600, cursor: "pointer" }}
            >
              Guardar en BD
            </button>
          }
        >
          <form id="form-editar-bd" onSubmit={guardarCambiosBD} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "13px", fontWeight: 600 }}>Nombre Completo</label>
              <input
                type="text"
                value={nombreEditado}
                onChange={(e) => setNombreEditado(e.target.value)}
                required
                style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", outline: "none" }}
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "13px", fontWeight: 600 }}>Matrícula</label>
              <input
                type="text"
                value={matriculaEditada}
                onChange={(e) => setMatriculaEditada(e.target.value)}
                required
                style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", outline: "none" }}
              />
            </div>
          </form>
        </ModalEmergente>
      )}

      {/* Modal 3: Eliminar */}
      {alumnoEliminar && (
        <ModalEmergente
          titulo="Eliminar Alumno"
          subtitulo="Eliminación de la Base de Datos"
          onCerrar={() => setEliminandoId(null)}
          pie={
            <button
              onClick={confirmarEliminacionBD}
              style={{ padding: "8px 16px", backgroundColor: "#dc2626", color: "#ffffff", border: "none", borderRadius: "6px", fontWeight: 600, cursor: "pointer" }}
            >
              Eliminar de la BD
            </button>
          }
        >
          <p style={{ margin: 0 }}>
            ¿Seguro que deseas eliminar a <strong>{alumnoEliminar.nombre_completo}</strong>? Esta acción borrará el registro de PostgreSQL.
          </p>
        </ModalEmergente>
      )}
    </section>
  );
}

export default TablaAlumnos;
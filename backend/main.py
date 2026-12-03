import os
import re
import secrets
import traceback
from pathlib import Path
import bcrypt
import jwt  # pip install pyjwt
import joblib
import numpy as np
from dotenv import load_dotenv
from fastapi import FastAPI, Depends, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from db import get_db
from datetime import date, datetime, timedelta, timezone


app = FastAPI(title="API Sistema de Riesgo Académico")

# Habilitar CORS para peticiones desde React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=True)
MODEL_PATH = BASE_DIR / "modelo_random_forest_proedu_90.joblib"

try:
    modelo_rf = joblib.load(MODEL_PATH)
    print("✅ Modelo Random Forest cargado correctamente.")
except Exception as e:
    print(f"❌ Error al cargar el modelo: {e}")
    modelo_rf = None

#endpoint 1 para listar todos los estudiantes con sus métricas y predicciones
@app.get("/api/estudiantes")
def listar_estudiantes(db: Session = Depends(get_db)):
    try:
        query = text("""
            SELECT 
                e.id_estudiante,
                e.matricula,
                CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', COALESCE(e.apellido_materno, '')) AS nombre_completo,
                COALESCE(c.clave, 'N/A') AS carrera,
                COALESCE(g.cuatrimestre, 1) AS cuatrimestre,
                COALESCE(g.nombre_grupo, 'A') AS grupo,
                COALESCE(p.riesgo, 'sin evaluar') AS riesgo,
                COALESCE(p.probabilidad, 0.0) AS probabilidad,
                COALESCE(AVG(cal.calificacion), 0.0) AS promedio,
                COALESCE(AVG(asis.porcentaje), 0.0) AS asistencia,
                COUNT(CASE WHEN cal.calificacion < 7.0 THEN 1 END) AS reprobadas
            FROM estudiantes e
            LEFT JOIN carreras c ON e.id_carrera = c.id_carrera
            LEFT JOIN inscripciones i ON e.id_estudiante = i.id_estudiante
            LEFT JOIN grupos g ON i.id_grupo = g.id_grupo
            LEFT JOIN cursamiento_materia cm ON i.id_inscripcion = cm.id_inscripcion
            LEFT JOIN calificaciones cal ON cm.id_cursamiento = cal.id_cursamiento
            LEFT JOIN asistencias asis ON cm.id_cursamiento = asis.id_cursamiento
            LEFT JOIN (
                SELECT DISTINCT ON (id_estudiante) id_estudiante, riesgo, probabilidad
                FROM predicciones_riesgo
                ORDER BY id_estudiante, fecha_prediccion DESC
            ) p ON e.id_estudiante = p.id_estudiante
            GROUP BY 
                e.id_estudiante, 
                e.matricula, 
                e.nombre, 
                e.apellido_paterno, 
                e.apellido_materno, 
                c.clave, 
                g.cuatrimestre, 
                g.nombre_grupo, 
                p.riesgo, 
                p.probabilidad
            ORDER BY e.id_estudiante ASC;
        """)
        
        resultados = db.execute(query).fetchall()
        lista = []
        for r in resultados:
            lista.append({
                "id_estudiante": r.id_estudiante,
                "matricula": r.matricula,
                "nombre_completo": (r.nombre_completo or "").strip(),
                "carrera": r.carrera,
                "cuatrimestre": int(r.cuatrimestre),
                "grupo": r.grupo,
                "promedio": round(float(r.promedio), 1),
                "asistencia": round(float(r.asistencia), 1),
                "reprobadas": int(r.reprobadas),
                "riesgo": r.riesgo,
                "probabilidad": float(r.probabilidad)
            })
        return lista
    except Exception as e:
        traceback.print_exc()  # muestra el error real en la consola de uvicorn
        raise HTTPException(status_code=500, detail=str(e))
    
# Endpoint 1.3: Listar todos los estudiantes para la Tabla General de React
@app.get("/api/estudiantes/{id_estudiante}/detalle")
def obtener_detalle_estudiante(id_estudiante: int, db: Session = Depends(get_db)):
    try:
        # 1. Datos básicos e indicadores principales
        query_general = text("""
            SELECT 
                e.id_estudiante,
                e.matricula,
                CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', COALESCE(e.apellido_materno, '')) AS nombre_completo,
                c.clave AS carrera,
                g.cuatrimestre,
                g.nombre_grupo AS grupo,
                p.riesgo,
                p.probabilidad,
                COALESCE(AVG(cal.calificacion), 0.0) AS promedio,
                COALESCE(AVG(asis.porcentaje), 0.0) AS asistencia
            FROM estudiantes e
            LEFT JOIN carreras c ON e.id_carrera = c.id_carrera
            LEFT JOIN inscripciones i ON e.id_estudiante = i.id_estudiante
            LEFT JOIN grupos g ON i.id_grupo = g.id_grupo
            LEFT JOIN cursamiento_materia cm ON i.id_inscripcion = cm.id_inscripcion
            LEFT JOIN calificaciones cal ON cm.id_cursamiento = cal.id_cursamiento
            LEFT JOIN asistencias asis ON cm.id_cursamiento = asis.id_cursamiento
            LEFT JOIN (
                SELECT DISTINCT ON (id_estudiante) id_estudiante, riesgo, probabilidad
                FROM predicciones_riesgo
                ORDER BY id_estudiante, fecha_prediccion DESC
            ) p ON e.id_estudiante = p.id_estudiante
            WHERE e.id_estudiante = :id
            GROUP BY e.id_estudiante, c.clave, g.cuatrimestre, g.nombre_grupo, p.riesgo, p.probabilidad;
        """)
        estudiante = db.execute(query_general, {"id": id_estudiante}).fetchone()

        if not estudiante:
            raise HTTPException(status_code=404, detail="Estudiante no encontrado")

        # 2. Materias reprobadas (calificación menor a 7.0)
        query_materias = text("""
            SELECT 
                m.nombre AS materia,
                cal.calificacion
            FROM estudiantes e
            JOIN inscripciones i ON e.id_estudiante = i.id_estudiante
            JOIN cursamiento_materia cm ON i.id_inscripcion = cm.id_inscripcion
            JOIN grupo_materia gm ON cm.id_grupo_materia = gm.id_grupo_materia
            JOIN materias m ON gm.id_materia = m.id_materia
            JOIN calificaciones cal ON cm.id_cursamiento = cal.id_cursamiento
            WHERE e.id_estudiante = :id AND cal.calificacion < 7.0;
        """)
        materias_reprobadas = db.execute(query_materias, {"id": id_estudiante}).fetchall()

        return {
            "id_estudiante": estudiante.id_estudiante,
            "matricula": estudiante.matricula,
            "nombre_completo": estudiante.nombre_completo.strip(),
            "carrera": estudiante.carrera or "N/A",
            "cuatrimestre": estudiante.cuatrimestre or 1,
            "grupo": estudiante.grupo or "A",
            "promedio": round(float(estudiante.promedio), 1),
            "asistencia": round(float(estudiante.asistencia), 1),
            "riesgo": estudiante.riesgo or "sin evaluar",
            "probabilidad": float(estudiante.probabilidad) if estudiante.probabilidad else 0.0,
            "materias_reprobadas": [
                {"nombre": m.materia, "calificacion": float(m.calificacion)}
                for m in materias_reprobadas
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- ENDPOINT 1.1: MODIFICAR ALUMNO EN POSTGRESQL ---
@app.put("/api/estudiantes/{id_estudiante}")
def actualizar_estudiante(id_estudiante: int, datos: dict, db: Session = Depends(get_db)):
    try:
        nombre_partes = datos.get("nombre_completo", "").strip().split(" ")
        nombre = nombre_partes[0] if len(nombre_partes) > 0 else ""
        apellido_paterno = nombre_partes[1] if len(nombre_partes) > 1 else ""
        apellido_materno = " ".join(nombre_partes[2:]) if len(nombre_partes) > 2 else ""

        query_update = text("""
            UPDATE estudiantes
            SET matricula = :matricula,
                nombre = :nombre,
                apellido_paterno = :apellido_paterno,
                apellido_materno = :apellido_materno
            WHERE id_estudiante = :id;
        """)
        db.execute(query_update, {
            "id": id_estudiante,
            "matricula": datos.get("matricula"),
            "nombre": nombre,
            "apellido_paterno": apellido_paterno,
            "apellido_materno": apellido_materno
        })
        db.commit()
        return {"mensaje": "Estudiante actualizado correctamente en PostgreSQL"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# --- ENDPOINT 1.2: ELIMINAR ALUMNO EN POSTGRESQL ---
@app.delete("/api/estudiantes/{id_estudiante}")
def eliminar_estudiante(id_estudiante: int, db: Session = Depends(get_db)):
    try:
        # Eliminar registros dependientes primero para evitar fallos de llave foránea
        db.execute(text("DELETE FROM predicciones_riesgo WHERE id_estudiante = :id;"), {"id": id_estudiante})
        db.execute(text("DELETE FROM cursamiento_materia WHERE id_inscripcion IN (SELECT id_inscripcion FROM inscripciones WHERE id_estudiante = :id);"), {"id": id_estudiante})
        db.execute(text("DELETE FROM inscripciones WHERE id_estudiante = :id;"), {"id": id_estudiante})
        db.execute(text("DELETE FROM estudiantes WHERE id_estudiante = :id;"), {"id": id_estudiante})
        db.commit()
        return {"mensaje": "Estudiante eliminado correctamente de PostgreSQL"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Endpoint 2: Predicción individual por ID de estudiante
@app.get("/api/predict/{id_estudiante}")
def predecir_riesgo_estudiante(id_estudiante: int, db: Session = Depends(get_db)):
    if modelo_rf is None:
        raise HTTPException(status_code=500, detail="El modelo no está disponible")

    try:
        # Consulta de datos reales del alumno y sus métricas en PostgreSQL
        query_metricas = text("""
            SELECT 
                e.id_estudiante,
                e.matricula,
                CONCAT(e.nombre, ' ', e.apellido_paterno, ' ', COALESCE(e.apellido_materno, '')) AS nombre_completo,
                COALESCE(c.clave, 'N/A') AS carrera,
                COALESCE(g.cuatrimestre, 1) AS cuatrimestre_corte,
                COALESCE(AVG(cal.calificacion), 8.0) AS promedio_calculado,
                COALESCE(AVG(cal.calificacion), 8.0) AS promedio_cuat_anterior,
                COUNT(CASE WHEN cal.calificacion < 7.0 THEN 1 END) AS reprobadas_calculadas,
                COUNT(CASE WHEN cal.calificacion < 7.0 THEN 1 END) AS reprobadas_acumuladas,
                COALESCE(AVG(cal.calificacion), 8.0) AS promedio_historico,
                COALESCE(AVG(asis.porcentaje), 100.0) AS asistencia_calculada
            FROM estudiantes e
            LEFT JOIN carreras c ON e.id_carrera = c.id_carrera
            LEFT JOIN inscripciones i ON e.id_estudiante = i.id_estudiante
            LEFT JOIN grupos g ON i.id_grupo = g.id_grupo
            LEFT JOIN cursamiento_materia cm ON i.id_inscripcion = cm.id_inscripcion
            LEFT JOIN calificaciones cal ON cm.id_cursamiento = cal.id_cursamiento
            LEFT JOIN asistencias asis ON cm.id_cursamiento = asis.id_cursamiento
            WHERE e.id_estudiante = :id_estudiante
            GROUP BY e.id_estudiante, e.matricula, e.nombre, e.apellido_paterno, e.apellido_materno, c.clave, g.cuatrimestre;
        """)
        
        datos = db.execute(query_metricas, {"id_estudiante": id_estudiante}).fetchone()

        if not datos:
            raise HTTPException(status_code=404, detail="Estudiante no encontrado")

        nombre_completo = datos.nombre_completo.strip()
        matricula = datos.matricula
        clave_carrera = datos.carrera
        cuatrimestre_corte = int(datos.cuatrimestre_corte)
        promedio_cuatri_actual = float(datos.promedio_calculado)
        promedio_cuat_anterior = float(datos.promedio_cuat_anterior)
        reprobadas_cuat_actual = int(datos.reprobadas_calculadas)
        reprobadas_acumuladas = int(datos.reprobadas_acumuladas)
        promedio_historico = float(datos.promedio_historico)
        asistencia_porcentaje = float(datos.asistencia_calculada)

        # Variables para el modelo Random Forest
        carrera_ASP = 1 if clave_carrera == "ASP" else 0
        carrera_DGS = 1 if clave_carrera == "DGS" else 0
        carrera_MEC = 1 if clave_carrera == "MEC" else 0
        carrera_NEG = 1 if clave_carrera == "NEG" else 0
        carrera_OCI = 1 if clave_carrera == "OCI" else 0

        tendencia_promedio = promedio_cuatri_actual - promedio_cuat_anterior
        ratio_reprobadas_acum = reprobadas_acumuladas / max(cuatrimestre_corte, 1)
        brecha_asistencia = 100.0 - asistencia_porcentaje

        features = np.array([[
            cuatrimestre_corte, promedio_cuatri_actual, promedio_cuat_anterior,
            reprobadas_cuat_actual, reprobadas_acumuladas, promedio_historico,
            asistencia_porcentaje, carrera_ASP, carrera_DGS, carrera_MEC,
            carrera_NEG, carrera_OCI, tendencia_promedio, ratio_reprobadas_acum, brecha_asistencia
        ]])

        prediccion_clase = int(modelo_rf.predict(features)[0])
        probabilidades = modelo_rf.predict_proba(features)[0]
        prob_riesgo = float(probabilidades[1]) if len(probabilidades) > 1 else float(probabilidades[0])
        probabilidad_porcentaje = round(prob_riesgo * 100, 2)

        if prob_riesgo >= 0.7:
            riesgo = "alto"
        elif prob_riesgo >= 0.4:
            riesgo = "medio"
        else:
            riesgo = "bajo"

        # Guardar la predicción en la base de datos
        insert_sql = text("""
            INSERT INTO predicciones_riesgo (id_estudiante, id_modelo, riesgo, probabilidad, fecha_prediccion)
            VALUES (:id_estudiante, 1, :riesgo, :probabilidad, NOW())
            RETURNING id_prediccion;
        """)
        res = db.execute(insert_sql, {
            "id_estudiante": id_estudiante,
            "riesgo": riesgo,
            "probabilidad": probabilidad_porcentaje
        })
        db.commit()
        id_prediccion = res.fetchone()[0]

        # JSON completo de respuesta con compatibilidad de claves
        return {
            "id_prediccion": id_prediccion,
            "id_estudiante": id_estudiante,
            "matricula": matricula,
            "nombre_completo": nombre_completo,
            "carrera": clave_carrera,
            "promedio": round(promedio_cuatri_actual, 2),
            "promedio_calculado": round(promedio_cuatri_actual, 2),
            "asistencia": round(asistencia_porcentaje, 2),
            "asistencia_calculada": round(asistencia_porcentaje, 2),
            "reprobadas": reprobadas_cuat_actual,
            "reprobadas_calculadas": reprobadas_cuat_actual,
            "riesgo": riesgo,
            "probabilidad": probabilidad_porcentaje,
            "clase_predicha": prediccion_clase
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


# 3. Endpoint para la Evolución del Riesgo (últimos 7 días)
@app.get("/api/analisis/evolucion")
def obtener_evolucion_riesgo(db: Session = Depends(get_db)):
    try:
        query = text("""
            SELECT 
                TO_CHAR(DATE(fecha_prediccion), 'DD Mon') AS fecha_formato,
                DATE(fecha_prediccion) AS fecha,
                COUNT(CASE WHEN riesgo = 'alto' THEN 1 END) AS alto,
                COUNT(CASE WHEN riesgo = 'medio' THEN 1 END) AS medio,
                COUNT(CASE WHEN riesgo = 'bajo' THEN 1 END) AS bajo
            FROM predicciones_riesgo
            WHERE fecha_prediccion >= CURRENT_DATE - INTERVAL '6 days'
            GROUP BY DATE(fecha_prediccion), TO_CHAR(DATE(fecha_prediccion), 'DD Mon')
            ORDER BY DATE(fecha_prediccion) ASC;
        """)
        resultados = db.execute(query).fetchall()

        # Construir matriz continua de 7 días (llenando días vacíos con 0)
        hoy = date.today()
        dias_map = { (hoy - timedelta(days=i)): {"fecha": (hoy - timedelta(days=i)).strftime("%d %b"), "alto": 0, "medio": 0, "bajo": 0} for i in range(6, -1, -1) }

        for r in resultados:
            if r.fecha in dias_map:
                dias_map[r.fecha] = {
                    "fecha": r.fecha_formato,
                    "alto": int(r.alto or 0),
                    "medio": int(r.medio or 0),
                    "bajo": int(r.bajo or 0)
                }

        return list(dias_map.values())
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# 4. Endpoint para Diagnóstico Dinámico de Patrones
@app.get("/api/analisis/patrones")
def obtener_patrones_detectados(db: Session = Depends(get_db)):
    try:
        # Alumnos en Riesgo Alto
        query_alto = text("""
            SELECT COUNT(DISTINCT id_estudiante) 
            FROM predicciones_riesgo 
            WHERE riesgo = 'alto' AND fecha_prediccion >= NOW() - INTERVAL '7 days';
        """)
        cant_alto = db.execute(query_alto).scalar() or 0

        # Alumnos con baja asistencia (< 75%)
        query_baja_asistencia = text("""
            SELECT COUNT(DISTINCT i.id_estudiante)
            FROM asistencias a
            JOIN cursamiento_materia cm ON a.id_cursamiento = cm.id_cursamiento
            JOIN inscripciones i ON cm.id_inscripcion = i.id_inscripcion
            WHERE a.porcentaje < 75.0;
        """)
        cant_baja_asistencia = db.execute(query_baja_asistencia).scalar() or 0

        # Alumnos estables (Riesgo Bajo o Asistencia >= 85%)
        query_estables = text("""
            SELECT COUNT(DISTINCT id_estudiante) 
            FROM predicciones_riesgo 
            WHERE riesgo = 'bajo';
        """)
        cant_estables = db.execute(query_estables).scalar() or 0

        return {
            "alumnos_riesgo_aumento": cant_alto,
            "alumnos_baja_asistencia": cant_baja_asistencia,
            "alumnos_estables": cant_estables,
            "ultima_actualizacion": "Hoy, " + date.today().strftime("%H:%M")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



# =====================================================================
# PERFIL DEL USUARIO (el cargo sale de la tabla roles y es solo lectura)
# =====================================================================
class PerfilIn(BaseModel):
    nombre: str
    correo: str | None = None


@app.get("/api/usuarios/{id_usuario}/perfil")
def obtener_perfil(id_usuario: int, db: Session = Depends(get_db)):
    row = db.execute(
        text("""
            SELECT u.id_usuario, u.nombre, u.correo, r.nombre AS cargo
            FROM usuarios u
            LEFT JOIN roles r ON u.id_rol = r.id_rol
            WHERE u.id_usuario = :id
        """),
        {"id": id_usuario},
    ).first()

    if not row:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    return {
        "id_usuario": row.id_usuario,
        "nombre": row.nombre or "",
        "cargo": row.cargo or "",
        "correo": row.correo or "",
    }


@app.put("/api/usuarios/{id_usuario}/perfil")
def actualizar_perfil(id_usuario: int, datos: PerfilIn, db: Session = Depends(get_db)):
    try:
        result = db.execute(
            text("""
                UPDATE usuarios
                SET nombre = :nombre, correo = :correo
                WHERE id_usuario = :id
            """),
            {
                "nombre": datos.nombre.strip(),
                "correo": (datos.correo or "").strip() or None,
                "id": id_usuario,
            },
        )
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    return {"ok": True}


# =====================================================================
# LOGIN DEL PERSONAL (correo o usuario + contraseña con hash bcrypt)
# =====================================================================
class LoginIn(BaseModel):
    identificador: str  # correo o usuario
    contrasena: str


@app.post("/api/login")
def login(datos: LoginIn, db: Session = Depends(get_db)):
    row = db.execute(
        text("""
            SELECT u.id_usuario, u.nombre, u.usuario, u.correo,
                   u.contrasena, u.activo, r.nombre AS rol
            FROM usuarios u
            LEFT JOIN roles r ON u.id_rol = r.id_rol
            WHERE LOWER(u.correo) = LOWER(:i) OR LOWER(u.usuario) = LOWER(:i)
        """),
        {"i": datos.identificador.strip()},
    ).first()

    valido = False
    if row and row.activo and row.contrasena:
        try:
            valido = bcrypt.checkpw(datos.contrasena.encode(), row.contrasena.encode())
        except ValueError:  # la contraseña guardada no es un hash bcrypt
            valido = False

    if not valido:
        # mismo mensaje para usuario inexistente, inactivo o clave incorrecta
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")

    return {
        "rol": "personal",
        "id_usuario": row.id_usuario,
        "nombre": row.nombre,
        "cargo": row.rol or "",
        "correo": row.correo or "",
    }


# =====================================================================
# REGISTRO DEL PERSONAL (protegido con un código de invitación del .env)
# =====================================================================
class RegistroIn(BaseModel):
    nombre: str
    usuario: str
    correo: str
    contrasena: str
    codigo: str


@app.post("/api/registro", status_code=201)
def registro(datos: RegistroIn, db: Session = Depends(get_db)):
    esperado = os.getenv("CODIGO_REGISTRO")
    if not esperado:
        raise HTTPException(status_code=503, detail="El registro está deshabilitado")
    if not secrets.compare_digest(datos.codigo.encode(), esperado.encode()):
        raise HTTPException(status_code=403, detail="Código de invitación incorrecto")

    nombre = datos.nombre.strip()
    usuario = datos.usuario.strip()
    correo = datos.correo.strip().lower()

    if not nombre or not usuario:
        raise HTTPException(status_code=400, detail="Nombre y usuario son obligatorios")
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", correo):
        raise HTTPException(status_code=400, detail="Correo no válido")
    if len(datos.contrasena) < 8 or len(datos.contrasena.encode()) > 72:
        raise HTTPException(status_code=400, detail="La contraseña debe tener entre 8 y 72 caracteres")

    existe = db.execute(
        text("SELECT 1 FROM usuarios WHERE LOWER(correo) = :c OR LOWER(usuario) = LOWER(:u)"),
        {"c": correo, "u": usuario},
    ).first()
    if existe:
        raise HTTPException(status_code=409, detail="Ese correo o usuario ya está registrado")

    rol = db.execute(
        text("SELECT id_rol FROM roles WHERE LOWER(nombre) = 'docente'")
    ).first()
    if not rol:
        raise HTTPException(status_code=500, detail="No existe el rol 'Docente' en la tabla roles")

    hash_ = bcrypt.hashpw(datos.contrasena.encode(), bcrypt.gensalt()).decode()

    try:
        db.execute(
            text("""
                INSERT INTO usuarios (nombre, usuario, correo, contrasena, id_rol, activo)
                VALUES (:nombre, :usuario, :correo, :contrasena, :rol, true)
            """),
            {"nombre": nombre, "usuario": usuario, "correo": correo,
             "contrasena": hash_, "rol": rol.id_rol},
        )
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    return {"ok": True}



# =====================================================================
# ACCESO DEL ALUMNO (matrícula + clave que crea en su primer acceso)
# La clave se guarda con hash bcrypt y la sesión es un token firmado (JWT).
# =====================================================================
JWT_SECRET = os.getenv("JWT_SECRET")
MAX_INTENTOS = 5
BLOQUEO_SEG = 60


def _limpiar(m: str) -> str:
    return re.sub(r"[^0-9a-z]", "", m.lower())


def _buscar_alumno(db: Session, matricula: str):
    return db.execute(
        text("""
            SELECT id_estudiante, matricula, nombre,
                   CONCAT_WS(' ', nombre, apellido_paterno, apellido_materno) AS nombre_completo,
                   contrasena, intentos_fallidos, bloqueado_hasta
            FROM estudiantes
            WHERE regexp_replace(lower(matricula), '[^0-9a-z]', '', 'g') = :m
        """),
        {"m": _limpiar(matricula)},
    ).first()


def _sesion_alumno(a):
    if not JWT_SECRET:
        raise HTTPException(status_code=503, detail="Falta JWT_SECRET en el .env")
    exp = datetime.now(timezone.utc) + timedelta(hours=8)
    token = jwt.encode(
        {"sub": str(a.id_estudiante), "rol": "alumno", "exp": exp},
        JWT_SECRET, algorithm="HS256",
    )
    return {
        "token": token,
        "usuario": {
            "rol": "alumno", "id_usuario": 0, "nombre": a.nombre_completo,
            "cargo": "Alumno", "correo": "", "matricula": a.matricula,
        },
    }


def alumno_actual(authorization: str | None = Header(default=None)) -> int:
    """Devuelve el id_estudiante que viene dentro del token (nunca de la URL)."""
    if not authorization or not authorization.startswith("Bearer ") or not JWT_SECRET:
        raise HTTPException(status_code=401, detail="Sesión no válida")
    try:
        datos = jwt.decode(authorization[7:], JWT_SECRET, algorithms=["HS256"])
        if datos.get("rol") != "alumno":
            raise ValueError("rol")
        return int(datos["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Sesión expirada o no válida")


class MatriculaIn(BaseModel):
    matricula: str


class ClaveIn(BaseModel):
    matricula: str
    clave: str


@app.post("/api/alumno/estado")
def alumno_estado(datos: MatriculaIn, db: Session = Depends(get_db)):
    a = _buscar_alumno(db, datos.matricula)
    if not a:
        raise HTTPException(status_code=404, detail="Matrícula no encontrada")
    return {"nombre": a.nombre or "", "tiene_clave": bool(a.contrasena)}


@app.post("/api/alumno/crear-clave")
def alumno_crear_clave(datos: ClaveIn, db: Session = Depends(get_db)):
    if len(datos.clave) < 6 or len(datos.clave.encode()) > 72:
        raise HTTPException(status_code=400, detail="La clave debe tener entre 6 y 72 caracteres.")
    a = _buscar_alumno(db, datos.matricula)
    if not a:
        raise HTTPException(status_code=404, detail="Matrícula no encontrada")
    if a.contrasena:
        raise HTTPException(status_code=409, detail="Este alumno ya tiene una clave.")

    hash_ = bcrypt.hashpw(datos.clave.encode(), bcrypt.gensalt()).decode()
    try:
        r = db.execute(
            text("""
                UPDATE estudiantes
                SET contrasena = :h, intentos_fallidos = 0, bloqueado_hasta = NULL
                WHERE id_estudiante = :id AND contrasena IS NULL
            """),
            {"h": hash_, "id": a.id_estudiante},
        )
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    if r.rowcount == 0:
        raise HTTPException(status_code=409, detail="Este alumno ya tiene una clave.")
    return _sesion_alumno(a)


def _alumno_por_id(db: Session, id_estudiante: int):
    return db.execute(
        text("""
            SELECT id_estudiante, matricula, nombre,
                   CONCAT_WS(' ', nombre, apellido_paterno, apellido_materno) AS nombre_completo,
                   contrasena, intentos_fallidos, bloqueado_hasta
            FROM estudiantes
            WHERE id_estudiante = :id
        """),
        {"id": id_estudiante},
    ).first()


def _cuatrimestre_alumno(db: Session, id_estudiante: int):
    """Cuatrimestre de su inscripción más reciente (mismo dato en todas sus pantallas)."""
    return db.execute(
        text("""
            SELECT g.cuatrimestre
            FROM inscripciones i
            JOIN grupos g ON g.id_grupo = i.id_grupo
            WHERE i.id_estudiante = :id
            ORDER BY i.fecha_inscripcion DESC, i.id_inscripcion DESC
            LIMIT 1
        """),
        {"id": id_estudiante},
    ).scalar()


def _comprobar_clave(db: Session, a, clave: str, codigo_fallo: int = 401):
    """Verifica la clave del alumno con bloqueo por intentos fallidos.
    Si es correcta reinicia el contador; si no, lanza HTTPException."""
    ahora = datetime.now(timezone.utc)
    if a.bloqueado_hasta and a.bloqueado_hasta > ahora:
        seg = int((a.bloqueado_hasta - ahora).total_seconds()) + 1
        raise HTTPException(status_code=429, detail=f"Demasiados intentos. Vuelve a intentarlo en {seg} segundos.")

    try:
        ok = bcrypt.checkpw(clave.encode(), a.contrasena.encode())
    except ValueError:
        ok = False

    if ok:
        db.execute(text("UPDATE estudiantes SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id_estudiante = :id"),
                   {"id": a.id_estudiante})
        db.commit()
        return

    intentos = (a.intentos_fallidos or 0) + 1
    if intentos >= MAX_INTENTOS:
        db.execute(text("UPDATE estudiantes SET intentos_fallidos = 0, bloqueado_hasta = :h WHERE id_estudiante = :id"),
                   {"h": ahora + timedelta(seconds=BLOQUEO_SEG), "id": a.id_estudiante})
        db.commit()
        raise HTTPException(status_code=429, detail=f"Demasiados intentos. Vuelve a intentarlo en {BLOQUEO_SEG} segundos.")

    db.execute(text("UPDATE estudiantes SET intentos_fallidos = :n WHERE id_estudiante = :id"),
               {"n": intentos, "id": a.id_estudiante})
    db.commit()
    restantes = MAX_INTENTOS - intentos
    msg = "queda 1 intento" if restantes == 1 else f"quedan {restantes} intentos"
    raise HTTPException(status_code=codigo_fallo, detail=f"Clave incorrecta. Te {msg}.")


@app.post("/api/alumno/login")
def alumno_login(datos: ClaveIn, db: Session = Depends(get_db)):
    a = _buscar_alumno(db, datos.matricula)
    if not a or not a.contrasena:
        raise HTTPException(status_code=401, detail="Matrícula o clave incorrectas.")
    _comprobar_clave(db, a, datos.clave)
    return _sesion_alumno(a)


# =====================================================================
# CONFIGURACIÓN DEL ALUMNO: ve sus datos (solo lectura) y cambia su clave
# =====================================================================
@app.get("/api/alumno/mis-datos")
def alumno_mis_datos(
    id_estudiante: int = Depends(alumno_actual),
    db: Session = Depends(get_db),
):
    a = _alumno_por_id(db, id_estudiante)
    if not a:
        raise HTTPException(status_code=404, detail="Alumno no encontrado")

    carrera = db.execute(
        text("""SELECT c.nombre FROM estudiantes e
                JOIN carreras c ON c.id_carrera = e.id_carrera
                WHERE e.id_estudiante = :id"""),
        {"id": id_estudiante},
    ).scalar()

    return {
        "nombre": a.nombre_completo,
        "matricula": a.matricula,
        "cuatrimestre": _cuatrimestre_alumno(db, id_estudiante),
        "carrera": carrera or "",
    }


class CambiarClaveIn(BaseModel):
    clave_actual: str
    clave_nueva: str


@app.post("/api/alumno/cambiar-clave")
def alumno_cambiar_clave(
    datos: CambiarClaveIn,
    id_estudiante: int = Depends(alumno_actual),
    db: Session = Depends(get_db),
):
    if len(datos.clave_nueva) < 6 or len(datos.clave_nueva.encode()) > 72:
        raise HTTPException(status_code=400, detail="La nueva clave debe tener entre 6 y 72 caracteres.")
    if datos.clave_nueva == datos.clave_actual:
        raise HTTPException(status_code=400, detail="La nueva clave debe ser distinta a la actual.")

    a = _alumno_por_id(db, id_estudiante)
    if not a or not a.contrasena:
        # clave restablecida por el personal: debe iniciar sesión de nuevo
        raise HTTPException(status_code=401, detail="Sesión no válida")

    # 403 = la clave actual no coincide (el 401 queda para token inválido)
    _comprobar_clave(db, a, datos.clave_actual, codigo_fallo=403)

    hash_ = bcrypt.hashpw(datos.clave_nueva.encode(), bcrypt.gensalt()).decode()
    try:
        db.execute(text("UPDATE estudiantes SET contrasena = :h WHERE id_estudiante = :id"),
                   {"h": hash_, "id": id_estudiante})
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    return {"ok": True}


# =====================================================================
# SEMÁFORO DEL ALUMNO: reutiliza la MISMA lógica del personal
# (obtener_detalle_estudiante y el modelo), pero el id sale del token,
# así que cada alumno solo puede ver sus propios datos.
# =====================================================================
@app.get("/api/alumno/mi-semaforo")
def mi_semaforo(
    id_estudiante: int = Depends(alumno_actual),
    db: Session = Depends(get_db),
):
    d = obtener_detalle_estudiante(id_estudiante, db)

    # Una fila por materia (el detalle trae una por evaluación reprobada)
    por_materia: dict[str, float] = {}
    for m in d["materias_reprobadas"]:
        por_materia[m["nombre"]] = min(por_materia.get(m["nombre"], 10.0), m["calificacion"])
    materias = [{"nombre": n, "calificacion": c} for n, c in por_materia.items()]

    # Riesgo: la última predicción guardada; si aún no tiene, se calcula con el mismo modelo
    nivel = str(d["riesgo"] or "").strip().lower()
    riesgo = nivel if nivel in ("alto", "medio", "bajo") else None
    if riesgo is None and modelo_rf is not None:
        try:
            riesgo = predecir_riesgo_estudiante(id_estudiante, db)["riesgo"]
        except Exception:
            riesgo = None

    carrera = db.execute(
        text("""SELECT c.nombre FROM estudiantes e
                JOIN carreras c ON c.id_carrera = e.id_carrera
                WHERE e.id_estudiante = :id"""),
        {"id": id_estudiante},
    ).scalar()

    factores = []
    if 0 < d["asistencia"] < 75:
        factores.append("Tu asistencia está por debajo del 75 %.")
    if materias:
        factores.append(f"Tienes {len(materias)} materia(s) reprobada(s).")
    if 0 < d["promedio"] < 8:
        factores.append("Tu promedio general es bajo: conviene reforzar tus materias.")

    return {
        "matricula": d["matricula"],
        "nombre": d["nombre_completo"],
        "carrera": carrera or d["carrera"],
        "cuatrimestre": _cuatrimestre_alumno(db, id_estudiante) or d["cuatrimestre"],
        "riesgo": riesgo,
        "promedio": d["promedio"] or None,
        "asistencia": d["asistencia"] or None,
        "reprobadas": len(materias),
        "materias_reprobadas": materias,
        "factores": factores,
    }


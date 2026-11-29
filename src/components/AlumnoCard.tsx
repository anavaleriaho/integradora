import React, { useMemo } from 'react';
import {
  AlertCircle,
  Users,
  GraduationCap,
  FileText,
  RefreshCw,
} from 'lucide-react';
import type { NivelRiesgo } from '../types';

export interface MateriaReprobada {
  nombre: string;
  calificacion?: number;
  cuatrimestre?: number;
}

export interface AlumnoCardProps {
  alumno?: {
    id: number;
    nombre: string;
    matricula: string;
    carrera: string;
    semestre?: number;
    cuatrimestre?: number;
    promedio?: number;
    asistencia?: number;
    reprobadas?: number;
    riesgo: NivelRiesgo | string;
    probabilidad?: number;
    factores?: string[];
    materias_reprobadas?: MateriaReprobada[];
  };
  onReevaluar?: (id: number) => void;
  procesando?: boolean;
}

const obtenerIniciales = (nombre?: string): string => {
  if (!nombre) return 'ST';
  const partes = nombre.trim().split(' ');
  if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
  return (partes[0][0] + (partes[1]?.[0] || '')).toUpperCase();
};

export const AlumnoCard: React.FC<AlumnoCardProps> = ({
  alumno,
  onReevaluar,
  procesando = false,
}) => {
  // Guard de seguridad contra props undefined
  if (!alumno) return null;

  const riesgo = (alumno.riesgo || 'medio').toLowerCase();
  const esAlto = riesgo === 'alto';
  const esMedio = riesgo === 'medio';

  const colorTema = esAlto ? '#dc2626' : esMedio ? '#d97706' : '#16a34a';
  const bgCard = esAlto ? '#fff5f5' : esMedio ? '#fffdf0' : '#f0fdf4';
  const borderCard = esAlto ? '#fecaca' : esMedio ? '#fde68a' : '#bbf7d0';
  const badgeBg = esAlto ? '#fee2e2' : esMedio ? '#fef3c7' : '#dcfce7';
  const avatarBg = esAlto ? '#e11d48' : esMedio ? '#d97706' : '#16a34a';

  const cuatri = alumno.cuatrimestre ?? alumno.semestre ?? 1;
  const numReprobadas =
    alumno.reprobadas ?? (alumno.materias_reprobadas?.length || 0);

  const factores = useMemo(() => {
    if (alumno.factores && alumno.factores.length > 0) return alumno.factores;
    const lista: string[] = [];
    if ((alumno.asistencia ?? 100) < 70) {
      lista.push(`Baja asistencia (${alumno.asistencia ?? 0}%)`);
    }
    if ((alumno.promedio ?? 10) < 7.0) {
      lista.push(`Promedio bajo (${(alumno.promedio ?? 0).toFixed(1)})`);
    }
    if (numReprobadas > 0) {
      lista.push(
        `${numReprobadas} ${
          numReprobadas === 1 ? 'materia reprobada' : 'materias reprobadas'
        }`
      );
    }
    if (esAlto) {
      lista.push('Retraso en entregas');
    }
    if (lista.length === 0) {
      lista.push('Sin factores de riesgo críticos');
    }
    return lista;
  }, [alumno.factores, alumno.asistencia, alumno.promedio, numReprobadas, esAlto]);

  return (
    <div
      style={{
        backgroundColor: bgCard,
        border: `1px solid ${borderCard}`,
        borderLeft: `5px solid ${colorTema}`,
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'center',
            flex: '1 1 300px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: avatarBg,
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '18px',
              flexShrink: 0,
            }}
          >
            {obtenerIniciales(alumno.nombre)}
          </div>
          <div>
            <h3
              style={{
                margin: '0 0 4px 0',
                fontSize: '18px',
                fontWeight: 700,
                color: '#1e3a8a',
              }}
            >
              {alumno.nombre}
            </h3>
            <div
              style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.4 }}
            >
              <div>{`Matrícula: ${alumno.matricula}`}</div>
              <div>{alumno.carrera}</div>
              <div>{`Cuatrimestre: ${cuatri}°`}</div>
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '12px 20px',
            border: '1px solid #f1f5f9',
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            minWidth: '200px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '6px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              backgroundColor: badgeBg,
              color: colorTema,
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <AlertCircle size={14} />
            <span>{`Riesgo ${riesgo}`}</span>
          </div>
          <div
            style={{
              fontSize: '28px',
              fontWeight: 800,
              color: colorTema,
              lineHeight: 1,
            }}
          >
            {`${alumno.probabilidad ?? 0}%`}
          </div>
          <span
            style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}
          >
            Probabilidad de riesgo
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '20px',
          alignItems: 'center',
          paddingTop: '4px',
        }}
      >
        <div>
          <h4
            style={{
              margin: '0 0 8px 0',
              fontSize: '14px',
              fontWeight: 700,
              color: '#1e3a8a',
            }}
          >
            Factores detectados
          </h4>
          <ul
            style={{
              margin: 0,
              paddingLeft: '18px',
              fontSize: '13px',
              lineHeight: 1.6,
            }}
          >
            {factores.map((factor, idx) => (
              <li
                key={idx}
                style={{
                  color: esAlto ? '#dc2626' : esMedio ? '#b45309' : '#15803d',
                }}
              >
                {factor}
              </li>
            ))}
          </ul>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#64748b',
              }}
            >
              <Users size={16} /> Asistencia
            </span>
            <strong style={{ color: '#1e3a8a', fontSize: '14px' }}>
              {`${alumno.asistencia ?? 0}%`}
            </strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#64748b',
              }}
            >
              <GraduationCap size={16} /> Promedio
            </span>
            <strong style={{ color: '#1e3a8a', fontSize: '14px' }}>
              {typeof alumno.promedio === 'number'
                ? alumno.promedio.toFixed(1)
                : '0.0'}
            </strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#64748b',
              }}
            >
              <FileText size={16} /> Reprobadas
            </span>
            <strong style={{ color: '#1e3a8a', fontSize: '14px' }}>
              {numReprobadas}
            </strong>
          </div>

          {onReevaluar && (
            <button
              onClick={() => onReevaluar(alumno.id)}
              disabled={procesando}
              style={{
                marginTop: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '12px',
                fontWeight: 600,
                cursor: procesando ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <RefreshCw size={13} className={procesando ? 'spin' : ''} />
              {procesando ? 'Re-evaluando...' : 'Re-evaluar IA'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AlumnoCard;
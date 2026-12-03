import { useEffect, useState } from "react";

type TabId = "terminos" | "privacidad" | "simplificado";

const TABS: { id: TabId; label: string }[] = [
  { id: "terminos", label: "Términos y condiciones" },
  { id: "privacidad", label: "Aviso de privacidad integral" },
  { id: "simplificado", label: "Aviso simplificado" },
];

const CSS = `
.legal {
  --azul-900: #1E416E;
  --azul-600: #3776ED;
  --azul-400: #558BC9;
  --azul-200: #9FBEE2;
  --gris-200: #D9DEE4;
  --gris-50: #F5F5F5;
  --rojo: #C70B0B;
  --verde: #138109;
  --amarillo: #C8960F;
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #1c2530;
  background: var(--gris-50);
  min-height: 100vh;
  padding: 2rem 1rem 4rem;
  line-height: 1.65;
}
.legal * { box-sizing: border-box; }
.legal__wrap { max-width: 860px; margin: 0 auto; }
.legal__head { margin-bottom: 1.5rem; }
.legal__brand { color: var(--azul-900); font-weight: 700; font-size: 1.9rem; letter-spacing: -0.02em; margin: 0; }
.legal__sub { color: #4a5666; margin: 0.25rem 0 0; }
.legal__tabs {
  display: flex; flex-wrap: wrap; gap: 0.5rem;
  border-bottom: 2px solid var(--gris-200); margin-bottom: 1.5rem;
}
.legal__tab {
  appearance: none; border: 0; background: transparent; cursor: pointer;
  padding: 0.7rem 1rem; font: inherit; font-weight: 600; color: #4a5666;
  border-bottom: 3px solid transparent; margin-bottom: -2px;
}
.legal__tab:hover { color: var(--azul-900); }
.legal__tab[aria-selected="true"] { color: var(--azul-900); border-bottom-color: var(--azul-600); }
.legal__tab:focus-visible { outline: 3px solid var(--azul-200); outline-offset: 2px; border-radius: 4px; }
.legal__card {
  background: #fff; border: 1px solid var(--gris-200); border-radius: 10px;
  padding: 2rem clamp(1.1rem, 4vw, 2.5rem);
}
.legal__meta { color: #5b6674; font-size: 0.9rem; margin: 0 0 1.5rem; }
.legal h2 { color: var(--azul-900); font-size: 1.25rem; margin: 2rem 0 0.5rem; }
.legal h2:first-of-type { margin-top: 0; }
.legal h3 { color: var(--azul-900); font-size: 1.1rem; margin: 1.5rem 0 0.4rem; }
.legal p { margin: 0 0 0.9rem; max-width: 72ch; }
.legal ul, .legal ol { margin: 0 0 1rem; padding-left: 1.4rem; max-width: 72ch; }
.legal li { margin-bottom: 0.35rem; }
.legal a { color: var(--azul-600); }
.legal__note {
  border-left: 4px solid var(--azul-400); background: #eef3fa;
  padding: 0.8rem 1rem; border-radius: 0 6px 6px 0; margin: 1rem 0; max-width: 72ch;
}
.legal__link {
  appearance: none; border: 0; background: none; padding: 0; font: inherit;
  color: var(--azul-600); text-decoration: underline; cursor: pointer;
}
.legal__simple {
  border: 1px solid var(--azul-200); background: #f3f7fd; border-radius: 8px;
  padding: 1.25rem 1.5rem;
}
.legal__simple h2 { margin-top: 0; }
.legal__foot { color: #5b6674; font-size: 0.85rem; margin-top: 1.5rem; text-align: center; }
@media print {
  .legal { background: #fff; padding: 0; }
  .legal__tabs { display: none; }
  .legal__card { border: 0; padding: 0; }
}
`;

function Terminos() {
  return (
    <>
      <p className="legal__meta">Última actualización: [02/12/2026]</p>

      <h2>1. Aceptación de los Términos</h2>
      <p>
        Al acceder y utilizar la plataforma web proedu (en adelante, "el Sistema"), el usuario
        (personal docente, administrativo o directivo autorizado) acepta quedar sujeto a los
        presentes Términos y Condiciones. Si no está de acuerdo, deberá abstenerse de utilizar el
        Sistema.
      </p>

      <h2>2. Descripción del Servicio</h2>
      <p>
        El Sistema es una herramienta tecnológica de apoyo a la gestión académica que procesa
        indicadores escolares (tales como historial de calificaciones, porcentajes de asistencia y
        asignaturas reprobadas) mediante modelos de aprendizaje automático (Random Forest) para
        identificar de forma preventiva posibles riesgos de deserción estudiantil.
      </p>

      <h2>3. Alcance de las Predicciones y Criterio Humano</h2>
      <p>
        Los indicadores, porcentajes o alertas visuales generados por el Sistema tienen un carácter
        exclusivamente informativo y preventivo. Dichos resultados representan probabilidades
        estadísticas basadas en datos históricos y no constituyen un diagnóstico definitivo. La
        institución y su personal autorizado son los únicos responsables de validar cada caso y
        determinar las acciones de tutoría o acompañamiento pertinentes.
      </p>

      <h2>4. Uso Autorizado y Confidencialidad</h2>
      <p>
        El acceso al Sistema está restringido al personal previamente autorizado por Universidad
        Tecnológica de Poanas. El usuario se obliga a:
      </p>
      <ul>
        <li>Mantener bajo estricta confidencialidad sus credenciales de acceso.</li>
        <li>
          Utilizar la información consultada únicamente con fines de retención escolar, tutoría y
          apoyo académico.
        </li>
        <li>
          No utilizar los reportes del Sistema para discriminar, etiquetar o tomar medidas punitivas
          contra ningún estudiante.
        </li>
      </ul>

      <h2>5. Protección de Datos Personales</h2>
      <p>
        El tratamiento de los datos académicos y personales procesados en el Sistema se realiza
        conforme a lo establecido en nuestro Aviso de Privacidad y en cumplimiento con la
        legislación mexicana vigente en materia de protección de datos personales.
      </p>

      <h2>6. Propiedad Intelectual</h2>
      <p>
        Todos los derechos sobre el software, código fuente, algoritmos, arquitectura, diseño
        gráfico y documentación del Sistema son propiedad de Herrera Ontiveros Ana Valeria, Luna
        Serrano Paola Michell, Martinez Castor Jeremy Alejandro, Merlin Ortega Jesus Alberto. Queda
        prohibida su reproducción, modificación, descompilación o distribución sin autorización
        expresa por escrito.
      </p>

      <h2>7. Limitación de Responsabilidad</h2>
      <p>
        Los desarrolladores no garantizan que el Sistema opere de forma ininterrumpida o libre de
        errores técnicos, ni asumen responsabilidad por decisiones administrativas tomadas por los
        usuarios. La precisión de los análisis depende directamente de la calidad y actualización
        de los datos proporcionados por la institución.
      </p>

      <h2>8. Legislación Aplicable</h2>
      <p>
        Para la interpretación y cumplimiento de los presentes Términos, las partes se someten a
        las leyes vigentes en los Estados Unidos Mexicanos y a la jurisdicción de los tribunales
        competentes en Durango, Durango.
      </p>
    </>
  );
}

function Privacidad() {
  return (
    <>
      <p className="legal__meta">Última actualización: Noviembre de 2026</p>
      <p>
        <strong>Sistema de Detección Temprana de Deserción Estudiantil — proedu</strong>
      </p>

      <h2>I. Identidad y domicilio del responsable</h2>
      <p>
        Universidad Tecnológica de Poanas, con domicilio en km. 2.0 Carretera, Vicente Guerrero
        s/n, El Refugio, C.P. 34800, Villa Unión, Durango, Durango, México, es responsable del
        tratamiento, uso y protección de los datos personales que se recaben y procesen a través de
        la plataforma web proedu, en cumplimiento con la Ley Federal de Protección de Datos
        Personales en Posesión de los Particulares (y/o la Ley General de Protección de Datos
        Personales en Posesión de Sujetos Obligados, según corresponda).
      </p>

      <h2>II. Datos personales que serán sometidos a tratamiento</h2>
      <p>
        Para cumplir con las finalidades descritas en el presente aviso, el Sistema procesa las
        siguientes categorías de datos personales y académicos:
      </p>
      <ul>
        <li>
          <strong>Datos de identificación de estudiantes:</strong> nombre completo, matrícula o
          número de control, carrera o programa educativo, semestre/cuatrimestre y grupo.
        </li>
        <li>
          <strong>Datos académicos:</strong> historial de calificaciones, porcentaje de
          asistencias, número de asignaturas reprobadas, estatus de inscripción y promedio general.
        </li>
        <li>
          <strong>Datos de usuarios del sistema (personal escolar):</strong> nombre completo,
          correo electrónico institucional, cargo o área (tutoría, coordinación, servicios
          escolares) y registros de actividad dentro de la plataforma.
        </li>
      </ul>
      <div className="legal__note">
        El Sistema no recaba ni procesa datos personales sensibles (tales como origen étnico,
        estado de salud clínico, creencias religiosas o afiliación política), salvo que se indique
        expresamente mediante consentimiento escrito previo.
      </div>

      <h2>III. Finalidades del tratamiento de los datos</h2>
      <p>
        Los datos personales recabados serán utilizados exclusivamente para las siguientes
        finalidades primarias (necesarias para el servicio):
      </p>
      <ol>
        <li>
          Analizar indicadores académicos mediante algoritmos de aprendizaje automático (Machine
          Learning) para estimar de forma preventiva el nivel de riesgo de deserción estudiantil
          (indicadores verde, amarillo o rojo).
        </li>
        <li>
          Generar reportes estadísticos y alertas tempranas para el departamento de Servicios
          Escolares, tutores y coordinadores académicos.
        </li>
        <li>
          Facilitar el seguimiento oportuno y la canalización de los estudiantes a programas de
          tutoría, asesoría académica o apoyo institucional.
        </li>
        <li>
          Gestionar el acceso, autenticación y auditoría de seguridad de los usuarios autorizados
          en la plataforma.
        </li>
      </ol>
      <p>
        <strong>Finalidades secundarias (opcionales):</strong> de manera adicional, los datos
        previamente anonimizados y disociados (sin que sea posible identificar a ningún alumno)
        podrán utilizarse para reentrenar y mejorar la precisión del modelo predictivo, así como
        para generar estadísticas institucionales de retención escolar.
      </p>

      <h2>IV. Transferencia de datos personales</h2>
      <p>
        Sus datos personales no serán vendidos, cedidos ni transferidos a terceros ajenos a
        Universidad Tecnológica de Poanas, salvo en los casos estrictamente previstos por la ley o
        por requerimiento de autoridad competente. La información únicamente es visible para el
        personal escolar previamente autorizado conforme a su perfil de acceso.
      </p>

      <h2>V. Medidas de seguridad</h2>
      <p>
        Para proteger la información contra daño, pérdida, alteración, destrucción o acceso no
        autorizado, proedu implementa medidas de seguridad administrativas, técnicas y físicas,
        incluyendo cifrado de contraseñas, control de acceso basado en roles (RBAC), protocolos de
        comunicación segura (HTTPS) y respaldos periódicos de la base de datos.
      </p>

      <h2>VI. Medios para ejercer los derechos ARCO</h2>
      <p>
        El titular de los datos personales (o su representante legal) tiene derecho a conocer qué
        datos tenemos, para qué los utilizamos y las condiciones de su uso (<strong>Acceso</strong>
        ); solicitar su corrección si están desactualizados o son inexactos (
        <strong>Rectificación</strong>); pedir que se eliminen de nuestros registros cuando
        considere que no están siendo utilizados adecuadamente (<strong>Cancelación</strong>); así
        como oponerse al uso de sus datos para fines específicos (<strong>Oposición</strong>).
      </p>
      <p>
        Para ejercer cualquiera de los derechos ARCO, deberá enviar una solicitud al correo
        electrónico <a href="mailto:proedu@gmail.com">proedu@gmail.com</a> o acudir directamente al
        departamento de trabajo social en el domicilio señalado, acompañando:
      </p>
      <ol>
        <li>Nombre completo del titular y matrícula.</li>
        <li>Copia de una identificación oficial vigente (credencial escolar o INE).</li>
        <li>Descripción clara de los datos respecto de los cuales busca ejercer algún derecho ARCO.</li>
      </ol>
      <p>
        El plazo máximo de respuesta a su solicitud será de <strong>20 días hábiles</strong>{" "}
        contados a partir de su recepción.
      </p>

      <h2>VII. Cambios al aviso de privacidad</h2>
      <p>
        El presente Aviso de Privacidad puede sufrir modificaciones o actualizaciones derivadas de
        nuevos requerimientos legales o mejoras en el Sistema. Cualquier cambio será notificado a
        través de la propia plataforma en la sección "Aviso de Privacidad".
      </p>
    </>
  );
}

function Simplificado({ onVerIntegral }: { onVerIntegral: () => void }) {
  return (
    <div className="legal__simple">
      <h2>Aviso de privacidad simplificado</h2>
      <p>
        Universidad Tecnológica de Poanas, con domicilio en Durango, Dgo., utilizará los datos
        académicos y de identificación registrados en proedu exclusivamente para analizar
        indicadores escolares, detectar de manera preventiva posibles riesgos de deserción
        estudiantil y brindar acompañamiento académico oportuno. Sus datos están protegidos y no
        serán compartidos con terceros.
      </p>
      <p>
        Puede consultar el{" "}
        <button type="button" className="legal__link" onClick={onVerIntegral}>
          Aviso de Privacidad Integral
        </button>{" "}
        y los mecanismos para ejercer sus derechos ARCO.
      </p>
    </div>
  );
}

function tabFromHash(): TabId {
  const h = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
  return TABS.some((t) => t.id === h) ? (h as TabId) : "terminos";
}

export default function TerminosPrivacidad() {
  const [tab, setTab] = useState<TabId>(tabFromHash);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const select = (id: TabId) => {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="legal">
      <style>{CSS}</style>
      <div className="legal__wrap">
        <header className="legal__head">
          <h1 className="legal__brand">proedu</h1>
          <p className="legal__sub">Información legal de la plataforma</p>
        </header>

        <div className="legal__tabs" role="tablist" aria-label="Documentos legales">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              className="legal__tab"
              onClick={() => select(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <section
          className="legal__card"
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
        >
          {tab === "terminos" && <Terminos />}
          {tab === "privacidad" && <Privacidad />}
          {tab === "simplificado" && <Simplificado onVerIntegral={() => select("privacidad")} />}
        </section>

        <p className="legal__foot">Universidad Tecnológica de Poanas · proedu</p>
      </div>
    </main>
  );
}

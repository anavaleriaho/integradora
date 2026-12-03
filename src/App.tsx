import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthProvider from './auth/AuthProvider';
import RutaProtegida from './auth/RutaProtegida';
import Login from './pages/Login';
import Registro from './pages/Registro';
import PanelGeneral from './pages/PanelGeneral';
import Alertas from './pages/Alertas';
import Analisis from './pages/Analisis';
import Alumnos from './pages/Alumnos';
import Estadisticas from './pages/Estadisticas';
import Reportes from './pages/Reportes';
import Configuracion from './pages/Configuracion';
import MiSemaforo from './pages/MiSemaforo';
import ConfiguracionAlumno from './pages/ConfiguracionAlumno';
import EnConstruccion from './pages/EnConstruccion';
import Terminos from './pages/TerminosPrivacidad';
import TablaAlumnos from "./components/alumnos/TablaAlumnos";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/terminos" element={<Terminos />} />

          {/* Pantallas del alumno */}
          <Route element={<RutaProtegida rol="alumno" />}>
            <Route path="/mi-semaforo" element={<MiSemaforo />} />
            <Route path="/mi-configuracion" element={<ConfiguracionAlumno />} />
          </Route>

          {/* Pantallas del personal docente */}
          <Route element={<RutaProtegida rol="personal" />}>
            <Route path="/" element={<Navigate to="/panel" replace />} />
            <Route path="/panel" element={<PanelGeneral />} />
            <Route path="/alertas" element={<Alertas />} />
            <Route path="/analisis" element={<Analisis />} />
            <Route path="/alumnos" element={<Alumnos />} />
            <Route path="/estadisticas" element={<Estadisticas />} />
            <Route path="/reportes" element={<Reportes />} />
            <Route path="/configuracion" element={<Configuracion />} />
            <Route path="*" element={<EnConstruccion />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

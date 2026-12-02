import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Cadastro from './pages/Cadastro';
import Inicio from './pages/Inicio';
import Explorar from './pages/Explorar';
import Estante from './pages/Estante';
import Sobre from './pages/Sobre';
import Livro from './pages/Livro';
import Perfil from './pages/Perfil';
import Avisos from './components/Avisos';


function RotaProtegida({ children }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function RotaPublica({ children }) {
  const token = localStorage.getItem('token');
  if (token) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <RotaPublica>
              <Login />
            </RotaPublica>
          }
        />

        <Route
          path="/cadastro"
          element={
            <RotaPublica>
              <Cadastro />
            </RotaPublica>
          }
        />

        <Route path="/sobre" element={<Sobre />} />

        <Route path="/" element={<RotaProtegida><Inicio /></RotaProtegida>} />
        <Route path="/estante" element={<RotaProtegida><Estante /></RotaProtegida>} />
        <Route path="/explorar" element={<RotaProtegida><Explorar /></RotaProtegida>} />
        <Route path="/perfil" element={<RotaProtegida><Perfil /></RotaProtegida>} />
        <Route path="/livro/:id" element={<RotaProtegida><Livro /></RotaProtegida>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Avisos />
    </BrowserRouter>
  );
}

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import AdminSpaces from './components/AdminSpaces';
import AdminReports from './components/AdminReports';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path='/perfil' element={<Profile />} />
        <Route path="/admin-espacios" element={<AdminSpaces />} />
        <Route path="/admin-reportes" element={<AdminReports />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
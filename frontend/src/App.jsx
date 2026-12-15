import { BrowserRouter, Routes, Route } from 'react-router-dom';
import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';
import UserHome from './pages/UserHome';
import AdminPackages from './pages/AdminPackages';
import Login from './pages/Login';
import Register from './pages/Register';
import LeTanPage from './pages/LeTanPage';
import HoiVienPage from './pages/HoiVienPage';
import PTPage from './pages/PTPage';
import DatLichPTPage from './pages/DatLichPTPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UserLayout />}>
          <Route index element={<UserHome />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="letan" element={<LeTanPage />} />
          <Route path="hoivien" element={<HoiVienPage />} />
          <Route path="pt" element={<PTPage />} />
          <Route path="datlich-pt" element={<DatLichPTPage />} />
        </Route>

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminPackages />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ShopProvider } from './context/ShopContext';
import AppLayout from './components/layout/AppLayout';
import HomePage from './pages/HomePage';
import SalesPage from './pages/SalesPage';
import UdhaarPage from './pages/UdhaarPage';
import InventoryPage from './pages/InventoryPage';
import HistoryPage from './pages/HistoryPage';

function App() {
  return (
    <ShopProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="sales" element={<SalesPage />} />
            <Route path="udhaar" element={<UdhaarPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ShopProvider>
  );
}

export default App;

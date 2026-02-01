import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import TableHomePage from './pages/TableHomePage';
import MenuPage from './pages/MenuPage';
import FoodDetailPage from './pages/FoodDetailPage';
import CartPage from './pages/CartPage';
import CallWaiterPage from './pages/CallWaiterPage';
import PayPage from './pages/PayPage';
import HistoryPage from './pages/HistoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* root -> table 1 */}
        <Route path="/" element={<Navigate to="/t/1" replace />} />

        <Route path="/t/:tableId" element={<TableHomePage />} />
        <Route path="/t/:tableId/menu" element={<MenuPage />} />
        <Route path="/t/:tableId/menu/:itemId" element={<FoodDetailPage />} />
        <Route path="/t/:tableId/cart" element={<CartPage />} />
        <Route path="/t/:tableId/call" element={<CallWaiterPage />} />
        <Route path="/t/:tableId/pay" element={<PayPage />} />
        <Route path="/t/:tableId/history" element={<HistoryPage />} />

        {/* fallback */}
        <Route path="*" element={<Navigate to="/t/1" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

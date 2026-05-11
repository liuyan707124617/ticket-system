import { Routes, Route } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import TicketMgmt from './pages/TicketMgmt'
import OrderMgmt from './pages/OrderMgmt'
import VerifyMgmt from './pages/VerifyMgmt'
import AdminLayout from './components/Layout'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<AdminLayout />}>
        <Route index element={<TicketMgmt />} />
        <Route path="orders" element={<OrderMgmt />} />
        <Route path="verify" element={<VerifyMgmt />} />
      </Route>
    </Routes>
  )
}

export default App

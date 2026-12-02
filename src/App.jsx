import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import Loader from './components/Loader'

const Public = lazy(() => import('./pages/Public'))
const AdminApp = lazy(() => import('./pages/admin/AdminApp'))

export default function App() {
  return (
    <>
      <Toaster position="top-center" theme="light" richColors closeButton />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/" element={<Public />} />
          <Route path="/c/:token" element={<Public />} />
          <Route path="/admin/*" element={<AdminApp />} />
          <Route path="*" element={<Public />} />
        </Routes>
      </Suspense>
    </>
  )
}

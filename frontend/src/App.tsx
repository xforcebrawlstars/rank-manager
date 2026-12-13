import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { AdminPage } from './admin/AdminPage'
import { ClubsPage } from './pages/ClubsPage'
import { HomePage } from './pages/HomePage'
import { MemberDetailPage } from './pages/MemberDetailPage'
import { MembersPage } from './pages/MembersPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SeasonsPage } from './pages/SeasonsPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="temporadas" element={<SeasonsPage />} />
            <Route path="membros" element={<MembersPage />} />
            <Route path="membros/:id" element={<MemberDetailPage />} />
            <Route path="clubes" element={<ClubsPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

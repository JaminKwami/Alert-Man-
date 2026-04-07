import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('access_token')
    if (!token) { setLoading(false); return }
    try {
      const data = await authService.getMe()
      setUser(data)
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadUser() }, [loadUser])

  const login = async (email, password) => {
    const data = await authService.login(email, password)
    setUser(data.user)
    navigate('/dashboard')
    return data
  }

  const logout = async () => {
    await authService.logout()
    setUser(null)
    navigate('/login')
  }

  const refreshUser = async () => {
    const data = await authService.getMe()
    setUser(data)
    return data
  }

  const value = {
    user,
    loading,
    login,
    logout,
    refreshUser,
    isAdmin: user?.role === 'admin',
    isRegistryOfficer: user?.role === 'registry_officer',
    isDirectorateHead: user?.role === 'directorate_head',
    isSecretary: user?.role === 'directorate_secretary',
    canManageUsers: user?.role === 'admin',
    canAccessManage: ['admin', 'management', 'directorate_head', 'registry_officer'].includes(user?.role),
    canRegisterCorrespondence: ['admin', 'registry_officer', 'directorate_secretary'].includes(user?.role),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}


import { useCallback, useEffect, useRef, useState } from 'react'
import authService from '../services/authService'
import { clearAccessToken, setAccessToken } from '../services/authToken'
import AuthContext from './authContext'

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const initializationRef = useRef(null)

  const login = useCallback(async (identifier, password) => {
    const data = await authService.login(identifier, password)

    setAccessToken(data.access_token)
    setUser(data.user)

    return data
  }, [])

  const register = useCallback(async (username, email, password) => {
    const data = await authService.register(username, email, password)

    setAccessToken(data.access_token)
    setUser(data.user)

    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      clearAccessToken()
      setUser(null)
    }
  }, [])

  useEffect(() => {
    if (!initializationRef.current) {
      initializationRef.current = (async () => {
        try {
          const data = await authService.refresh()

          setAccessToken(data.access_token)
          setUser(data.user)
        } catch {
          clearAccessToken()
          setUser(null)
        } finally {
          setIsLoading(false)
        }
      })()
    }
  }, [])

  const value = {
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    role: user?.role || null,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider

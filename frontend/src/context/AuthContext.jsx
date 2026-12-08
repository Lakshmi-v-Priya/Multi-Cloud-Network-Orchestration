
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'

import authService from '../services/authService'
import {
  setAccessToken,
  clearAccessToken,
} from '../services/authToken'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  // Authenticate the user.
  const login = useCallback(async (identifier, password) => {
    setIsLoading(true)

    try {
      const data = await authService.login(identifier, password)

      setAccessToken(data.access_token)
      setUser(data.user)

      return data.user
    } catch (error) {
      clearAccessToken()
      setUser(null)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Clear the current session.
  const logout = useCallback(async () => {
    try {
      if (user) {
        await authService.logout()
      }
    } catch (error) {
      // Local logout must work even if the API is unavailable.
      console.error('Logout API request failed:', error)
    } finally {
      clearAccessToken()
      setUser(null)
    }
  }, [user])

  const isAuthenticated = Boolean(user)

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated,
      isLoading,
      login,
      logout,
    }),
    [user, isAuthenticated, isLoading, login, logout]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Custom hook for accessing authentication information.
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider'
    )
  }

  return context
}

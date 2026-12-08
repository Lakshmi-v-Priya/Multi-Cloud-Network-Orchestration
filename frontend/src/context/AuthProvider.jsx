
import { useCallback, useEffect, useRef, useState } from 'react'

import authService from '../services/authService'
import {
  clearAccessToken,
  setAccessToken,
} from '../services/authToken'

import AuthContext from './authContext'

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Prevent duplicate initialization requests during React StrictMode.
  const initializationRef = useRef(null)

  // Normal username/email and password login.
  const login = useCallback(async (identifier, password) => {
    const data = await authService.login(identifier, password)

    setAccessToken(data.access_token)
    setUser(data.user)

    return data
  }, [])

  // Google authentication.
  const googleLogin = useCallback(async (credential) => {
    const data = await authService.googleLogin(credential)

    setAccessToken(data.access_token)
    setUser(data.user)

    return data
  }, [])

  // Logout.
  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      clearAccessToken()
      setUser(null)
    }
  }, [])

  // Restore the session using the HttpOnly refresh cookie.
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
    googleLogin,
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

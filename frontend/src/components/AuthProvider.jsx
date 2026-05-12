import { useCallback, useMemo, useState } from 'react'

import { login as loginRequest } from '../services/auth'
import { AUTH_STORAGE_KEY } from '../services/apiClient'
import { AuthContext } from './authContext'

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) {
      return { token: null, role: null, username: null }
    }

    const parsed = JSON.parse(raw)
    if (!parsed?.token || !parsed?.role || !parsed?.username) {
      return { token: null, role: null, username: null }
    }

    return parsed
  } catch {
    return { token: null, role: null, username: null }
  }
}

function persistAuthState(nextState) {
  if (!nextState?.token) {
    localStorage.removeItem(AUTH_STORAGE_KEY)
    return
  }

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState))
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(readStoredAuth)

  const login = useCallback(async (username, password) => {
    const response = await loginRequest({ username, password })
    const nextState = {
      token: response.access_token,
      role: response.role,
      username: response.username,
    }

    persistAuthState(nextState)
    setAuthState(nextState)
    return response
  }, [])

  const logout = useCallback(() => {
    persistAuthState(null)
    setAuthState({ token: null, role: null, username: null })
  }, [])

  const value = useMemo(
    () => ({
      ...authState,
      isAuthenticated: Boolean(authState.token),
      login,
      logout,
    }),
    [authState, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
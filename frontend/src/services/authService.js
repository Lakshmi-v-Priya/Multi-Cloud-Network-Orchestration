
import api from './api'

const authService = {
  async login(identifier, password) {
    const response = await api.post('/auth/login', {
      identifier,
      password,
    })
    return response.data
  },

  async register(username, email, password) {
    const response = await api.post('/auth/register', {
      username,
      email,
      password,
    })
    return response.data
  },

  async refresh() {
    const response = await api.post('/auth/refresh')
    return response.data
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me')
    return response.data
  },

  async logout() {
    const response = await api.post('/auth/logout')
    return response.data
  },
}

export default authService


import axios from 'axios'
import { getAccessToken } from './authToken'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  timeout: 180000,
  headers: {
    'Content-Type': 'application/json',
  },
  // Required to send and receive the HttpOnly refresh cookie.
  withCredentials: true,
})

// Attach the in-memory access token to API requests.
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

export default api

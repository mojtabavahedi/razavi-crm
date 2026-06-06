import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios'
import { emitLogout, getToken } from './token'

const baseURL = import.meta.env.VITE_API_URL ?? '/api'

export const client: AxiosInstance = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach bearer token to every request.
client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 401 → force logout (clears token, broadcasts logout event).
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      emitLogout()
    }
    return Promise.reject(error)
  },
)

export default client

import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
})

const tryRequests = async (requestFactories) => {
  let lastError

  for (const requestFactory of requestFactories) {
    try {
      return await requestFactory()
    } catch (error) {
      lastError = error

      const status = error?.response?.status
      if (status && status !== 404 && status !== 405) {
        throw error
      }
    }
  }

  throw lastError
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export const loginUser = (data) => api.post('/auth/login', data)

export const registerUser = (data) => api.post('/auth/register', data)

export const getAllShipments = (params = {}) =>
  tryRequests([
    () => api.get('/shipments', { params }),
    () => api.get('/admin/shipments', { params }),
  ])

export const createShipment = (data) =>
  tryRequests([
    () => api.post('/shipments', data),
    () => api.post('/admin/shipments', data),
  ])

export const getShipmentByTrackingId = (trackingId) =>
  tryRequests([
    () => api.get(`/shipments/track/${trackingId}`),
    () => api.get(`/admin/shipments/track/${trackingId}`),
  ])

export const updateShipment = (id, data) =>
  tryRequests([
    () => api.put(`/shipments/${id}`, data),
    () => api.put(`/admin/shipments/${id}`, data),
  ])

export const updateStatus = (id, status) =>
  tryRequests([
    () => api.put(`/shipments/${id}/status`, { status }),
    () => api.put(`/shipments/${id}`, { status }),
    () => api.put(`/admin/shipments/${id}/status`, { status }),
    () => api.put(`/admin/shipments/${id}`, { status }),
  ])

export const deleteShipment = (id) =>
  tryRequests([
    () => api.delete(`/shipments/${id}`),
    () => api.delete(`/admin/shipments/${id}`),
  ])

export const getUsers = () =>
  tryRequests([() => api.get('/users'), () => api.get('/admin/users')])

export const updateUserStatus = (id, blocked) =>
  tryRequests([
    () => api.put(`/users/${id}/status`, { blocked }),
    () => api.put(`/users/${id}`, { blocked }),
    () => api.put(`/admin/users/${id}/status`, { blocked }),
    () => api.put(`/admin/users/${id}`, { blocked }),
  ])

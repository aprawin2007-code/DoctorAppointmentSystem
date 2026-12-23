import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medibook_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = error.config?.url || '';
      const isAuthEndpoint = path.includes('/auth/login') || path.includes('/auth/register');
      if (!isAuthEndpoint) {
        localStorage.removeItem('medibook_token');
        localStorage.removeItem('medibook_user');
        if (window.location.pathname !== '/login') {
          window.dispatchEvent(new Event('medibook:unauthorized'));
        }
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const authApi = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
};

export const doctorApi = {
  getAll: (specialization) =>
    api
      .get('/doctors', { params: specialization ? { specialization } : undefined })
      .then((r) => r.data),
  getById: (id) => api.get(`/doctors/${id}`).then((r) => r.data),
  getMe: () => api.get('/doctors/me').then((r) => r.data),
  update: (id, payload) => api.put(`/doctors/${id}`, payload).then((r) => r.data),
  getSlots: (id, date) =>
    api.get(`/doctors/${id}/slots`, { params: { date } }).then((r) => r.data),
  getAvailability: (id) => api.get(`/doctors/${id}/availability`).then((r) => r.data),
  addAvailability: (id, payload) =>
    api.post(`/doctors/${id}/availability`, payload).then((r) => r.data),
  deleteAvailability: (id, availabilityId) =>
    api.delete(`/doctors/${id}/availability/${availabilityId}`).then((r) => r.data),
};

export const appointmentApi = {
  book: (payload) => api.post('/appointments', payload).then((r) => r.data),
  getPatientAppointments: () => api.get('/appointments/patient').then((r) => r.data),
  getDoctorAppointments: () => api.get('/appointments/doctor').then((r) => r.data),
  updateStatus: (id, status) =>
    api.patch(`/appointments/${id}/status`, { status }).then((r) => r.data),
};

export const settingsApi = {
  getPublic: () => api.get('/settings').then((r) => r.data),
};

export const adminApi = {
  getStats: () => api.get('/admin/stats').then((r) => r.data),
  getAppointments: () => api.get('/admin/appointments').then((r) => r.data),
  getPatients: () => api.get('/admin/patients').then((r) => r.data),
  createDoctor: (payload) => api.post('/admin/doctors', payload).then((r) => r.data),
  deleteDoctor: (id) => api.delete(`/admin/doctors/${id}`).then((r) => r.data),
  updateSettings: (payload) => api.put('/admin/settings', payload).then((r) => r.data),
};

export default api;

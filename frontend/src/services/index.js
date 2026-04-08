import api from './api'

export const authService = {
  login: async (email, password) => {
    const { data } = await api.post('/auth/login/', { email, password })
    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    return data
  },

  logout: async () => {
    try {
      const refresh = localStorage.getItem('refresh_token')
      await api.post('/auth/logout/', { refresh })
    } finally {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
    }
  },

  getMe: () => api.get('/auth/me/').then(r => r.data),

  updateProfile: (data) => {
    const form = new FormData()
    Object.entries(data).forEach(([k, v]) => { if (v !== undefined) form.append(k, v) })
    return api.patch('/auth/profile/', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data)
  },

  changePassword: (payload) => api.post('/auth/change-password/', payload).then(r => r.data),
}

export const userService = {
  list: (params) => api.get('/auth/users/', { params }).then(r => r.data),
  get: (id) => api.get(`/auth/users/${id}/`).then(r => r.data),
  create: (data) => api.post('/auth/users/', data).then(r => r.data),
  update: (id, data) => api.patch(`/auth/users/${id}/`, data).then(r => r.data),
  deactivate: (id) => api.delete(`/auth/users/${id}/`).then(r => r.data),
}

export const departmentService = {
  list: (params) => api.get('/directorates/', { params }).then(r => r.data),
  get: (id) => api.get(`/directorates/${id}/`).then(r => r.data),
  create: (data) => api.post('/directorates/', data).then(r => r.data),
  update: (id, data) => api.patch(`/directorates/${id}/`, data).then(r => r.data),
  delete: (id) => api.delete(`/directorates/${id}/`).then(r => r.data),
}

export const divisionService = {
  list: (params) => api.get('/directorates/divisions/', { params }).then(r => r.data),
  get: (id) => api.get(`/directorates/divisions/${id}/`).then(r => r.data),
  create: (data) => api.post('/directorates/divisions/', data).then(r => r.data),
  update: (id, data) => api.patch(`/directorates/divisions/${id}/`, data).then(r => r.data),
  delete: (id) => api.delete(`/directorates/divisions/${id}/`).then(r => r.data),
}

export const alertRecipientService = {
  list: (params) => api.get('/directorates/alert-recipients/', { params }).then(r => r.data),
  get: (id) => api.get(`/directorates/alert-recipients/${id}/`).then(r => r.data),
  create: (data) => api.post('/directorates/alert-recipients/', data).then(r => r.data),
  update: (id, data) => api.patch(`/directorates/alert-recipients/${id}/`, data).then(r => r.data),
  delete: (id) => api.delete(`/directorates/alert-recipients/${id}/`).then(r => r.data),
}

export const staffService = {
  list: (params) => api.get('/directorates/staff/', { params }).then(r => r.data),
  get: (id) => api.get(`/directorates/staff/${id}/`).then(r => r.data),
  create: (data) => api.post('/directorates/staff/', data).then(r => r.data),
  update: (id, data) => api.patch(`/directorates/staff/${id}/`, data).then(r => r.data),
  delete: (id) => api.delete(`/directorates/staff/${id}/`).then(r => r.data),
}

export const staffGroupService = {
  list: (params) => api.get('/directorates/staff-groups/', { params }).then(r => r.data),
  get: (id) => api.get(`/directorates/staff-groups/${id}/`).then(r => r.data),
  create: (data) => api.post('/directorates/staff-groups/', data).then(r => r.data),
  update: (id, data) => api.patch(`/directorates/staff-groups/${id}/`, data).then(r => r.data),
  delete: (id) => api.delete(`/directorates/staff-groups/${id}/`).then(r => r.data),
}

export const correspondenceService = {
  list: (params) => api.get('/correspondence/', { params }).then(r => r.data),
  get: (id) => api.get(`/correspondence/${id}/`).then(r => r.data),
  create: (data) => api.post('/correspondence/', data).then(r => r.data),
  update: (id, data) => api.patch(`/correspondence/${id}/`, data).then(r => r.data),
  archive: (id) => api.delete(`/correspondence/${id}/`).then(r => r.data),
  assign: (id, data) => api.post(`/correspondence/${id}/assign/`, data).then(r => r.data),
  updateStatus: (id, data) => api.post(`/correspondence/${id}/status/`, data).then(r => r.data),
  uploadAttachment: (id, file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/correspondence/${id}/attachments/`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data)
  },
  deleteAttachment: (corrId, attachId) =>
    api.delete(`/correspondence/${corrId}/attachments/${attachId}/`).then(r => r.data),
  dashboard: () => api.get('/correspondence/dashboard/').then(r => r.data),
  calendar: (params) => api.get('/correspondence/calendar/', { params }).then(r => r.data),
  listComments: (id) => api.get(`/correspondence/${id}/comments/`).then(r => r.data),
  addComment: (id, body) => api.post(`/correspondence/${id}/comments/`, { body }).then(r => r.data),
  deleteComment: (corrId, commentId) => api.delete(`/correspondence/${corrId}/comments/${commentId}/`).then(r => r.data),
  snooze: (id, days) => api.post(`/reminders/snooze/${id}/`, { days }).then(r => r.data),
}

export const notificationService = {
  list: (params) => api.get('/notifications/', { params }).then(r => r.data),
  unreadCount: () => api.get('/notifications/unread-count/').then(r => r.data),
  markRead: (id) => api.post(`/notifications/${id}/read/`).then(r => r.data),
  markAllRead: () => api.post('/notifications/mark-all-read/').then(r => r.data),
  delete: (id) => api.delete(`/notifications/${id}/delete/`).then(r => r.data),
  clearRead: () => api.post('/notifications/clear-read/').then(r => r.data),

  // Email Health Monitoring
  getEmailHealthChecks: (params) => api.get('/notifications/email-health/', { params }).then(r => r.data?.results ?? r.data),
  getEmailHealthSummary: () => api.get('/notifications/email-health/summary/').then(r => r.data),
  runEmailHealthCheck: () => api.post('/notifications/email-health/run-check/').then(r => r.data),
}

export const reportService = {
  summary: () => api.get('/reports/summary/').then(r => r.data),
  pending: () => api.get('/reports/pending/').then(r => r.data),
  completed: (params) => api.get('/reports/completed/', { params }).then(r => r.data),
  overdue: () => api.get('/reports/overdue/').then(r => r.data),
  byDirectorate: () => api.get('/reports/by-directorate/').then(r => r.data),
  byOfficer: () => api.get('/reports/by-officer/').then(r => r.data),
  upcoming: () => api.get('/reports/upcoming/').then(r => r.data),
}

export const reminderService = {
  list: () => api.get('/reminders/').then(r => r.data),
}

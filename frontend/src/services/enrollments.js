import { apiClient } from './apiClient'

export function listEnrollments(query = {}) {
  return apiClient.get('/enrollments', { query })
}

export function getEnrollment(enrollmentId) {
  return apiClient.get(`/enrollments/${enrollmentId}`)
}

export function createEnrollment(payload) {
  return apiClient.post('/enrollments', { body: payload })
}

export function deleteEnrollment(enrollmentId) {
  return apiClient.del(`/enrollments/${enrollmentId}`)
}

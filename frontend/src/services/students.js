import { apiClient } from './apiClient'

export function listStudents() {
  return apiClient.get('/students')
}

export function getStudent(studentId) {
  return apiClient.get(`/students/${studentId}`)
}

export function createStudent(payload) {
  return apiClient.post('/students', { body: payload })
}

export function updateStudent(studentId, payload) {
  return apiClient.patch(`/students/${studentId}`, { body: payload })
}

export function deleteStudent(studentId) {
  return apiClient.del(`/students/${studentId}`)
}

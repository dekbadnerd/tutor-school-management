import { apiClient } from './apiClient'

export function listTeachers() {
  return apiClient.get('/teachers')
}

export function getTeacher(teacherId) {
  return apiClient.get(`/teachers/${teacherId}`)
}

export function createTeacher(payload) {
  return apiClient.post('/teachers', { body: payload })
}

export function updateTeacher(teacherId, payload) {
  return apiClient.patch(`/teachers/${teacherId}`, { body: payload })
}

export function deleteTeacher(teacherId) {
  return apiClient.del(`/teachers/${teacherId}`)
}

export function listTeacherUsers() {
  return apiClient.get('/users/teachers')
}

export function createUser(payload) {
  return apiClient.post('/users', { body: payload })
}

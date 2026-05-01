import { apiClient } from './apiClient'

export function listCourses() {
  return apiClient.get('/courses')
}

export function getCourse(courseId) {
  return apiClient.get(`/courses/${courseId}`)
}

export function createCourse(payload) {
  return apiClient.post('/courses', { body: payload })
}

export function updateCourse(courseId, payload) {
  return apiClient.patch(`/courses/${courseId}`, { body: payload })
}

export function deleteCourse(courseId) {
  return apiClient.del(`/courses/${courseId}`)
}

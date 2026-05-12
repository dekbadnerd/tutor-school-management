import { apiClient } from './apiClient'

export async function login({ username, password }) {
  return apiClient.post('/login', {
    body: { username, password },
  })
}
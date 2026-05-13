import { apiClient, AUTH_STORAGE_KEY } from './apiClient'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

function readAuthToken() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw)
    return parsed?.token || null
  } catch {
    return null
  }
}

function clearAuthAndRedirectIfNeeded() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
}

export function listInvoices() {
  return apiClient.get('/invoices')
}

export function payInvoice(invoiceId) {
  return apiClient.post(`/invoices/${invoiceId}/pay`)
}

export function confirmInvoice(invoiceId) {
  return apiClient.patch(`/invoices/${invoiceId}/confirm`)
}

export async function downloadInvoicePdf(invoiceId) {
  const token = readAuthToken()
  const response = await fetch(`${API_BASE_URL}/invoices/${invoiceId}/pdf`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })

  if (response.status === 401) {
    clearAuthAndRedirectIfNeeded()
    throw new Error('Not authenticated')
  }

  if (!response.ok) {
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      const message = typeof data?.detail === 'string' ? data.detail : 'Failed to download PDF'
      throw new Error(message)
    }
    throw new Error('Failed to download PDF')
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `invoice-${invoiceId}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}
import { apiClient } from './apiClient'

export function listInvoices() {
  return apiClient.get('/invoices')
}

export function payInvoice(invoiceId) {
  return apiClient.post(`/invoices/${invoiceId}/pay`)
}
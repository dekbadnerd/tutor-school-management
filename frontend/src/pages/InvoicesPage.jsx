import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'

import DataTable from '../components/DataTable'
import PageCard from '../components/PageCard'
import { useAuth } from '../components/useAuth'
import { useToast } from '../components/useToast'
import { listInvoices, payInvoice } from '../services/invoices'

const allowedRoles = new Set(['admin', 'receptionist'])

export default function InvoicesPage() {
  const { role } = useAuth()
  const { pushToast } = useToast()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(false)
  const [payingInvoiceId, setPayingInvoiceId] = useState(null)

  const canAccess = allowedRoles.has(role)

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true)
      const data = await listInvoices()
      setInvoices(Array.isArray(data) ? data : [])
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [pushToast])

  useEffect(() => {
    if (!canAccess) {
      return
    }

    queueMicrotask(() => {
      fetchInvoices()
    })
  }, [canAccess, fetchInvoices])

  const columns = useMemo(
    () => [
      { key: 'id', label: 'ID' },
      { key: 'student_name', label: 'Student' },
      { key: 'course_name', label: 'Course' },
      {
        key: 'amount',
        label: 'Amount',
        render: (invoice) => Number(invoice.amount || 0).toLocaleString(),
      },
      {
        key: 'status',
        label: 'Status',
        render: (invoice) => {
          const status = invoice.status
          const isPaid = status === 'paid'
          return (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                isPaid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
            >
              {isPaid ? 'Paid' : 'Pending'}
            </span>
          )
        },
      },
      {
        key: 'created_at',
        label: 'Created',
        render: (invoice) => (invoice.created_at ? new Date(invoice.created_at).toLocaleString() : '-'),
      },
    ],
    [],
  )

  async function onPay(invoice) {
    if (invoice.status !== 'pending') {
      return
    }

    try {
      setPayingInvoiceId(invoice.id)
      await payInvoice(invoice.id)
      pushToast('Invoice marked as paid', 'success')
      await fetchInvoices()
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setPayingInvoiceId(null)
    }
  }

  if (!canAccess) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <PageCard
      title="Invoices"
      subtitle="Mock billing invoices generated per enrollment"
      actions={
        <button
          type="button"
          onClick={fetchInvoices}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
        >
          Refresh
        </button>
      }
    >
      {loading ? (
        <p className="text-sm text-stone-500">Loading invoices...</p>
      ) : (
        <DataTable
          columns={columns}
          rows={invoices}
          emptyLabel="No invoices found"
          actions={(invoice) => (
            <div className="flex flex-wrap gap-2">
              {invoice.status === 'pending' ? (
                <button
                  type="button"
                  disabled={payingInvoiceId === invoice.id}
                  onClick={() => onPay(invoice)}
                  className="rounded-md bg-stone-900 px-2 py-1 text-xs font-medium text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {payingInvoiceId === invoice.id ? 'Paying...' : 'Pay'}
                </button>
              ) : (
                <span className="text-xs text-stone-500">—</span>
              )}
            </div>
          )}
        />
      )}
    </PageCard>
  )
}
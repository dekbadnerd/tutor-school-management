import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'

import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import PageCard from '../components/PageCard'
import { useAuth } from '../components/useAuth'
import { useToast } from '../components/useToast'
import { confirmInvoice, downloadInvoicePdf, listInvoices, payInvoice } from '../services/invoices'

const allowedRoles = new Set(['admin', 'receptionist'])

export default function InvoicesPage() {
  const { role } = useAuth()
  const { pushToast } = useToast()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(false)
  const [payingInvoiceId, setPayingInvoiceId] = useState(null)
  const [confirmingInvoiceId, setConfirmingInvoiceId] = useState(null)
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [detailInvoice, setDetailInvoice] = useState(null)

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
          const isAwaiting = status === 'awaiting_confirmation'
          const label = isPaid ? 'Paid' : isAwaiting ? 'Awaiting Confirmation' : 'Pending'
          return (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                isPaid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : isAwaiting
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
            >
              {label}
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

  function openDetail(invoice) {
    setDetailInvoice(invoice)
    setIsDetailOpen(true)
  }

  const detailStatus = detailInvoice?.status
  const detailStatusLabel =
    detailStatus === 'paid'
      ? 'Paid'
      : detailStatus === 'awaiting_confirmation'
        ? 'Awaiting Confirmation'
        : 'Pending'

  async function onPay(invoice) {
    if (invoice.status !== 'pending') {
      return
    }

    try {
      setPayingInvoiceId(invoice.id)
      await payInvoice(invoice.id)
      pushToast('Payment submitted (awaiting confirmation)', 'success')
      await fetchInvoices()
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setPayingInvoiceId(null)
    }
  }

  async function onConfirm(invoice) {
    if (invoice.status !== 'awaiting_confirmation') {
      return
    }

    try {
      setConfirmingInvoiceId(invoice.id)
      await confirmInvoice(invoice.id)
      pushToast('Transfer confirmed', 'success')
      await fetchInvoices()
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setConfirmingInvoiceId(null)
    }
  }

  async function onDownloadPdf(invoice) {
    try {
      setDownloadingInvoiceId(invoice.id)
      await downloadInvoicePdf(invoice.id)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setDownloadingInvoiceId(null)
    }
  }

  if (!canAccess) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <>
      <PageCard
        title="Invoices"
        subtitle="Manual transfer workflow: pending → awaiting confirmation → paid"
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
                <button
                  type="button"
                  onClick={() => openDetail(invoice)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Detail
                </button>

                <button
                  type="button"
                  disabled={downloadingInvoiceId === invoice.id}
                  onClick={() => onDownloadPdf(invoice)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {downloadingInvoiceId === invoice.id ? 'Downloading...' : 'Download PDF'}
                </button>

                {invoice.status === 'pending' ? (
                  <button
                    type="button"
                    disabled={payingInvoiceId === invoice.id}
                    onClick={() => onPay(invoice)}
                    className="rounded-md bg-stone-900 px-2 py-1 text-xs font-medium text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {payingInvoiceId === invoice.id ? 'Paying...' : 'Pay'}
                  </button>
                ) : invoice.status === 'awaiting_confirmation' ? (
                  <button
                    type="button"
                    disabled={confirmingInvoiceId === invoice.id}
                    onClick={() => onConfirm(invoice)}
                    className="rounded-md border border-blue-300 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {confirmingInvoiceId === invoice.id ? 'Confirming...' : 'Confirm Transfer'}
                  </button>
                ) : (
                  <span className="text-xs text-stone-500">—</span>
                )}
              </div>
            )}
          />
        )}
      </PageCard>

      <Modal
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Invoice Detail"
        footer={
          <button
            type="button"
            onClick={() => setIsDetailOpen(false)}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            Close
          </button>
        }
      >
        {detailInvoice ? (
          <dl className="grid gap-3 text-sm text-stone-700 md:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Invoice ID</dt>
              <dd className="mt-1 font-medium text-stone-900">{detailInvoice.id}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Status</dt>
              <dd className="mt-1 font-medium text-stone-900">{detailStatusLabel}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Student</dt>
              <dd className="mt-1 font-medium text-stone-900">{detailInvoice.student_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Course</dt>
              <dd className="mt-1 font-medium text-stone-900">{detailInvoice.course_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Amount</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {Number(detailInvoice.amount || 0).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Created</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {detailInvoice.created_at ? new Date(detailInvoice.created_at).toLocaleString() : '-'}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-stone-500">Select an invoice to view details.</p>
        )}
      </Modal>
    </>
  )
}
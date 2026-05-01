export default function Modal({ title, open, onClose, children, footer }) {
  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-5 shadow-xl">
        <header className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-xl text-stone-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-stone-500 hover:bg-stone-100"
          >
            Close
          </button>
        </header>

        <div>{children}</div>

        {footer ? <footer className="mt-5 flex items-center justify-end gap-2">{footer}</footer> : null}
      </div>
    </div>
  )
}

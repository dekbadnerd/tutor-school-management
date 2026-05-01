export default function DataTable({ columns, rows, rowKey = 'id', emptyLabel = 'No data', actions }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200">
      <table className="min-w-full divide-y divide-stone-200 text-left">
        <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-3 py-3 font-medium">
                {col.label}
              </th>
            ))}
            {actions ? <th className="px-3 py-3 font-medium">Actions</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 bg-white text-sm text-stone-700">
          {rows.length === 0 ? (
            <tr>
              <td
                className="px-3 py-6 text-center text-stone-500"
                colSpan={columns.length + (actions ? 1 : 0)}
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row[rowKey]}>
                {columns.map((col) => (
                  <td key={col.key} className="px-3 py-3 align-top">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
                {actions ? <td className="px-3 py-3">{actions(row)}</td> : null}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

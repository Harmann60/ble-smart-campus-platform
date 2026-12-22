import { useFeed } from '../useFeed'

export default function Canteen() {
  const { rows, error } = useFeed('/api/nfc/logs', 3000)
  const payments = rows?.filter((row) => row.scan_type === 'CANTEEN_PAYMENT') || []
  const paid = payments.filter((row) => row.status === 'GRANTED')
  const total = paid.reduce((sum, row) => sum + Number(row.amount || 0), 0)

  return (
    <div className="space-y-6">
      <header data-enter>
        <h1>Canteen payments</h1>
        <p>Payments from the latest 50 campus card scans.</p>
      </header>
      {error && (
        <p role="status">
          Can’t refresh payments. {rows && 'Showing the last available records.'} Retrying…
        </p>
      )}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Successful payments', paid.length],
          ['Declined payments', payments.length - paid.length],
          ['Amount collected', '₹' + total.toLocaleString('en-IN')],
        ].map(([label, value]) => (
          <div key={label} data-enter className="card">
            <p>{label}</p>
            <h2 className="text-3xl mt-2">{rows ? value : '—'}</h2>
          </div>
        ))}
      </section>
      <section data-enter className="card">
        <h2>Recent transactions</h2>
        {!payments.length && (
          <p className="empty">
            {rows
              ? 'No canteen payments in these scans.'
              : error
                ? 'Payment data unavailable.'
                : 'Loading payments…'}
          </p>
        )}
        <ul className="events">
          {payments.map((row) => (
            <li key={row.id}>
              <span className="avatar">{(row.user_name || '?')[0]}</span>
              <div>
                <b>{row.user_name || 'Unknown student'}</b>
                <p>
                  {row.item && row.item + ' · '}
                  {row.rfid_uid}
                </p>
              </div>
              <div className="ml-auto text-right">
                <b>{row.status === 'GRANTED' ? '₹' + row.amount : 'Declined'}</b>
                <p>
                  {new Date(row.timestamp).toLocaleString('en-GB', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

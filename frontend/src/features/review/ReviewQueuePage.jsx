// Owner: Cedeño
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueue } from './api'
import { QueueTable } from './components/QueueTable'
import { QueueTabs } from './components/QueueTabs'

export function ReviewQueuePage() {
  const queue = useQueue()
  const [activeTab, setActiveTab] = useState('ALL')
  const navigate = useNavigate()

  const reports = queue.data ?? []
  const counts = {
    ALL: reports.length,
    PENDING_REVIEW: reports.filter((report) => report.status === 'PENDING_REVIEW').length,
    UNVERIFIED: reports.filter((report) => report.status === 'UNVERIFIED').length,
  }
  const rows = activeTab === 'ALL' ? reports : reports.filter((report) => report.status === activeTab)

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <h1 className="text-lg font-semibold">Review queue</h1>
      {queue.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading reports…
        </p>
      ) : queue.isError ? (
        <p className="text-sm text-destructive" role="alert">
          Couldn't load the queue: {queue.error.message}
        </p>
      ) : (
        <>
          <QueueTabs counts={counts} active={activeTab} onChange={setActiveTab} />
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports to review.</p>
          ) : (
            <div className="rounded-lg border">
              <QueueTable reports={rows} onOpen={(id) => navigate(`/console/queue/${id}`)} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

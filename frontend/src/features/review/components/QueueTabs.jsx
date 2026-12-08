// Owner: Cedeño
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING_REVIEW', label: 'Pending Review' },
  { value: 'UNVERIFIED', label: 'Unverified' },
]

export function QueueTabs({ counts, active, onChange }) {
  return (
    <Tabs value={active} onValueChange={onChange}>
      <TabsList>
        {TABS.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
            <span className="text-xs text-muted-foreground tabular-nums">{counts[tab.value]}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

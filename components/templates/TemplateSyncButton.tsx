'use client'

import { useState } from 'react'
import { RefreshCw, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

export default function TemplateSyncButton({ templateId }: { templateId: string }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSync() {
    setLoading(true)
    try {
      const res = await fetch('/api/templates/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(`Status updated: ${data.status}`)
        router.refresh()
      } else {
        toast.error(data.error || 'Sync failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleSync}
      disabled={loading}
      className="btn btn-ghost"
      style={{ padding: '6px 10px', fontSize: '12px' }}
      title="Refresh status from Meta"
    >
      {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
      Sync
    </button>
  )
}

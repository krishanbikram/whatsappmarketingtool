'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Header from '@/components/layout/Header'
import { toast } from 'sonner'
import {
  Inbox, RefreshCw, CheckCheck, Star, Phone, MessageCircle,
  StickyNote, ChevronDown, Loader2, Mail
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────
type InboxStatus = 'NEW' | 'READ' | 'CONTACTED' | 'CONVERTED' | 'NOT_INTERESTED' | 'FOLLOW_UP'

interface InboxMsg {
  id: string
  fromPhone: string
  fromName: string | null
  messageText: string
  messageType: string
  mediaUrl: string | null
  waMessageId: string
  receivedAt: string
  isRead: boolean
  isStarred: boolean
  status: InboxStatus
  notes: string | null
  calledAt: string | null
  campaign: { id: string; name: string } | null
  client:   { id: string; businessName: string } | null
}

interface Client { id: string; businessName: string }

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatPhone(phone: string) {
  // 9779841234567 → +977 984-123-4567
  const raw = phone.replace(/\D/g, '')
  if (raw.startsWith('977') && raw.length >= 12) {
    const local = raw.slice(3)
    return `+977 ${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`
  }
  return `+${raw}`
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 1)   return 'just now'
  if (mins < 60)  return `${mins} min ago`
  if (hours < 24) return `${hours} hr ago`
  return `${days} day${days > 1 ? 's' : ''} ago`
}

const STATUS_OPTIONS: { value: InboxStatus; label: string; color: string }[] = [
  { value: 'NEW',            label: '🆕 New',            color: '#3b82f6' },
  { value: 'READ',           label: '👁️ Read',           color: '#6b7280' },
  { value: 'CONTACTED',      label: '📞 Contacted',      color: '#f59e0b' },
  { value: 'CONVERTED',      label: '✅ Converted',      color: '#25d366' },
  { value: 'NOT_INTERESTED', label: '❌ Not Interested', color: '#ef4444' },
  { value: 'FOLLOW_UP',      label: '🔔 Follow Up',      color: '#a855f7' },
]

const FILTERS = ['All', 'Unread', 'Starred', 'NEW', 'FOLLOW_UP', 'CONTACTED', 'CONVERTED'] as const

// ─── Note Modal ───────────────────────────────────────────────────────────────
function NoteModal({ msg, onSave, onClose }: { msg: InboxMsg; onSave: (id: string, note: string) => void; onClose: () => void }) {
  const [note, setNote] = useState(msg.notes || '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    await onSave(msg.id, note)
    setSaving(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-6 space-y-4"
        style={{ background: '#18181b', border: '1px solid #3f3f46' }}>
        <h3 className="text-white font-semibold text-lg">
          {msg.notes ? 'Edit Note' : 'Add Note'}
        </h3>
        <p className="text-zinc-400 text-sm">
          {msg.fromName || 'Unknown'} · {formatPhone(msg.fromPhone)}
        </p>
        <textarea
          className="w-full rounded-xl p-3 text-sm text-white resize-none"
          style={{ background: '#27272a', border: '1px solid #3f3f46', minHeight: '120px' }}
          placeholder="e.g. Called, interested in gold plan. Will follow up on Friday."
          value={note}
          onChange={e => setNote(e.target.value)}
          autoFocus
        />
        <div className="flex gap-3 justify-end">
          <button onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-white transition-colors"
            style={{ background: '#27272a' }}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
            style={{ background: '#25d366', color: '#000' }}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : null}
            Save Note
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Message Card ─────────────────────────────────────────────────────────────
function MessageCard({
  msg,
  onUpdate,
  onNoteClick,
}: {
  msg: InboxMsg
  onUpdate: (id: string, data: Partial<InboxMsg>) => void
  onNoteClick: (msg: InboxMsg) => void
}) {
  const [statusOpen, setStatusOpen] = useState(false)
  const [loading, setLoading] = useState<string | null>(null)

  async function patch(data: Record<string, unknown>) {
    const res = await fetch(`/api/inbox/${msg.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed')
    const updated = await res.json()
    onUpdate(msg.id, updated)
  }

  async function handleRead() {
    if (msg.isRead) return
    try { await patch({ isRead: true, status: msg.status === 'NEW' ? 'READ' : msg.status }) }
    catch { /* silent */ }
  }

  async function handleStar() {
    setLoading('star')
    try { await patch({ isStarred: !msg.isStarred }) }
    catch { toast.error('Failed to update') }
    setLoading(null)
  }

  async function handleStatus(status: InboxStatus) {
    setLoading('status')
    setStatusOpen(false)
    try { await patch({ status }) }
    catch { toast.error('Failed to update status') }
    setLoading(null)
  }

  async function handleCall() {
    setLoading('call')
    try {
      await patch({ status: 'CONTACTED', calledAt: new Date().toISOString() })
      toast.success('Marked as Contacted')
    } catch { toast.error('Failed') }
    setLoading(null)
  }

  function copyPhone() {
    navigator.clipboard.writeText(`+${msg.fromPhone}`)
    toast.success('Number copied!')
  }

  const statusInfo = STATUS_OPTIONS.find(s => s.value === msg.status)

  return (
    <div
      onClick={handleRead}
      className="rounded-2xl p-4 space-y-3 transition-all cursor-pointer hover:scale-[1.005]"
      style={{
        background: msg.isRead ? '#18181b' : '#1a2035',
        border: `1px solid ${msg.isRead ? '#27272a' : '#2d3a5a'}`,
      }}>

      {/* Row 1: Name + time + star */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {!msg.isRead && (
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: '#3b82f6' }} />
          )}
          <span className="font-semibold text-white truncate">
            {msg.fromName || 'Unknown Contact'}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-zinc-500 text-xs whitespace-nowrap">{timeAgo(msg.receivedAt)}</span>
          <button onClick={e => { e.stopPropagation(); handleStar() }}
            className="transition-transform hover:scale-110"
            disabled={loading === 'star'}>
            <Star size={15} fill={msg.isStarred ? '#f59e0b' : 'none'} color={msg.isStarred ? '#f59e0b' : '#6b7280'} />
          </button>
        </div>
      </div>

      {/* Phone */}
      <button
        onClick={e => { e.stopPropagation(); copyPhone() }}
        className="text-xs hover:text-blue-400 transition-colors text-zinc-400 flex items-center gap-1">
        📋 {formatPhone(msg.fromPhone)}
      </button>

      {/* Message */}
      <div className="rounded-xl px-3 py-2 text-sm text-zinc-300"
        style={{ background: '#27272a' }}>
        {msg.messageText}
      </div>

      {/* Labels */}
      {(msg.campaign || msg.client) && (
        <div className="flex flex-wrap gap-2">
          {msg.client && (
            <span className="text-xs px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(37,211,102,0.15)', color: '#25d366' }}>
              🏢 {msg.client.businessName}
            </span>
          )}
          {msg.campaign && (
            <span className="text-xs px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(168,85,247,0.15)', color: '#a855f7' }}>
              📣 {msg.campaign.name}
            </span>
          )}
        </div>
      )}

      {/* Note */}
      {msg.notes && (
        <div className="rounded-xl px-3 py-2 text-xs text-amber-200"
          style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)' }}>
          📝 {msg.notes}
        </div>
      )}

      {/* Action row */}
      <div className="flex flex-wrap items-center gap-2 pt-1" onClick={e => e.stopPropagation()}>
        {/* Call */}
        <a href={`tel:+${msg.fromPhone}`}
          onClick={handleCall}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:opacity-80"
          style={{ background: 'rgba(37,211,102,0.15)', color: '#25d366' }}>
          <Phone size={12} /> Call
        </a>

        {/* WhatsApp */}
        <a href={`https://wa.me/${msg.fromPhone}`} target="_blank" rel="noreferrer"
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:opacity-80"
          style={{ background: 'rgba(37,211,102,0.1)', color: '#4ade80' }}>
          <MessageCircle size={12} /> WhatsApp
        </a>

        {/* Star toggle */}
        <button onClick={handleStar}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:opacity-80"
          style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
          <Star size={12} fill={msg.isStarred ? '#f59e0b' : 'none'} />
          {msg.isStarred ? 'Unstar' : 'Star'}
        </button>

        {/* Note */}
        <button onClick={() => onNoteClick(msg)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:opacity-80"
          style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>
          <StickyNote size={12} /> Note
        </button>

        {/* Status */}
        <div className="relative ml-auto">
          <button
            onClick={() => setStatusOpen(v => !v)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:opacity-80"
            style={{ background: '#27272a', color: statusInfo?.color || '#9ca3af' }}>
            {statusInfo?.label || msg.status}
            <ChevronDown size={11} />
          </button>
          {statusOpen && (
            <div className="absolute right-0 bottom-8 z-10 rounded-xl overflow-hidden shadow-2xl"
              style={{ background: '#27272a', border: '1px solid #3f3f46', minWidth: '160px' }}>
              {STATUS_OPTIONS.map(opt => (
                <button key={opt.value} onClick={() => handleStatus(opt.value)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-white/5 transition-colors"
                  style={{ color: opt.color }}>
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function InboxPage() {
  const [messages, setMessages]     = useState<InboxMsg[]>([])
  const [total, setTotal]           = useState(0)
  const [unreadCount, setUnread]    = useState(0)
  const [page, setPage]             = useState(1)
  const [loading, setLoading]       = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter]         = useState<typeof FILTERS[number]>('All')
  const [clientId, setClientId]     = useState('')
  const [clients, setClients]       = useState<Client[]>([])
  const [noteTarget, setNoteTarget] = useState<InboxMsg | null>(null)
  const [markingAll, setMarkingAll] = useState(false)
  const autoRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function buildParams(pg = page) {
    const p = new URLSearchParams()
    if (clientId)           p.set('clientId', clientId)
    if (filter === 'Unread') p.set('unreadOnly', 'true')
    if (filter === 'Starred') p.set('isStarred', 'true')
    if (['NEW','FOLLOW_UP','CONTACTED','CONVERTED'].includes(filter)) p.set('status', filter)
    p.set('page', String(pg))
    return p.toString()
  }

  const fetchMessages = useCallback(async (silent = false, pg = 1) => {
    if (!silent) setLoading(true)
    try {
      const res  = await fetch(`/api/inbox?${buildParams(pg)}`)
      const data = await res.json()
      if (pg === 1) setMessages(data.messages || [])
      else setMessages(prev => [...prev, ...(data.messages || [])])
      setTotal(data.total || 0)
      setUnread(data.unreadCount || 0)
      setPage(pg)
    } catch { if (!silent) toast.error('Failed to load inbox') }
    finally { if (!silent) setLoading(false) }
  }, [filter, clientId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchMessages(false, 1)
  }, [fetchMessages])

  // Auto-refresh every 30s
  useEffect(() => {
    autoRef.current = setInterval(() => fetchMessages(true, 1), 30000)
    return () => { if (autoRef.current) clearInterval(autoRef.current) }
  }, [fetchMessages])

  // Load clients for filter dropdown
  useEffect(() => {
    fetch('/api/clients').then(r => r.json()).then(d => setClients(d.clients || d || [])).catch(() => {})
  }, [])

  function handleUpdate(id: string, updated: Partial<InboxMsg>) {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, ...updated } : m))
    if (updated.isRead === true) setUnread(c => Math.max(0, c - 1))
  }

  async function handleSaveNote(id: string, note: string) {
    try {
      const res = await fetch(`/api/inbox/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: note }),
      })
      const updated = await res.json()
      handleUpdate(id, updated)
      toast.success('Note saved')
    } catch { toast.error('Failed to save note') }
  }

  async function handleMarkAllRead() {
    setMarkingAll(true)
    try {
      await fetch('/api/inbox/mark-all-read', { method: 'POST' })
      setMessages(prev => prev.map(m => ({ ...m, isRead: true })))
      setUnread(0)
      toast.success('All messages marked as read')
    } catch { toast.error('Failed to mark all read') }
    setMarkingAll(false)
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchMessages(false, 1)
    setRefreshing(false)
  }

  const hasMore = messages.length < total

  return (
    <div className="animate-fade-in min-h-screen" style={{ background: '#09090b' }}>
      <Header
        title={
          <span className="flex items-center gap-2">
            Inbox
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold"
                style={{ background: '#ef4444', color: '#fff', minWidth: '20px' }}>
                {unreadCount}
              </span>
            )}
          </span>
        }
        subtitle="Incoming replies from your WhatsApp contacts"
      />

      <div className="p-6 space-y-5 max-w-3xl mx-auto">
        {/* Top action row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex gap-2">
            <button onClick={handleRefresh} disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all"
              style={{ background: '#27272a', color: '#a1a1aa' }}>
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} disabled={markingAll}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all"
                style={{ background: 'rgba(37,211,102,0.15)', color: '#25d366' }}>
                {markingAll ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
                Mark All Read
              </button>
            )}
          </div>

          {/* Client filter */}
          <select
            value={clientId}
            onChange={e => { setClientId(e.target.value); setPage(1) }}
            className="px-3 py-2 rounded-xl text-sm"
            style={{ background: '#27272a', color: '#a1a1aa', border: '1px solid #3f3f46', outline: 'none' }}>
            <option value="">All Clients</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.businessName}</option>)}
          </select>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(f => {
            const label = f === 'Unread' ? `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}` : f
            return (
              <button key={f} onClick={() => { setFilter(f); setPage(1) }}
                className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                style={{
                  background: filter === f ? '#25d366' : '#27272a',
                  color: filter === f ? '#000' : '#a1a1aa',
                }}>
                {label}
              </button>
            )
          })}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-2xl p-4 animate-pulse h-40"
                style={{ background: '#18181b' }} />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(37,211,102,0.1)' }}>
              <Mail size={28} style={{ color: '#25d366' }} />
            </div>
            <h3 className="text-white font-semibold text-lg">No replies yet</h3>
            <p className="text-zinc-500 text-sm max-w-xs">
              When contacts reply to your campaigns, they will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map(msg => (
              <MessageCard
                key={msg.id}
                msg={msg}
                onUpdate={handleUpdate}
                onNoteClick={setNoteTarget}
              />
            ))}
            {hasMore && (
              <button
                onClick={() => fetchMessages(false, page + 1)}
                className="w-full py-3 rounded-xl text-sm font-medium transition-all hover:opacity-80"
                style={{ background: '#27272a', color: '#a1a1aa' }}>
                Load more ({total - messages.length} remaining)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Note modal */}
      {noteTarget && (
        <NoteModal
          msg={noteTarget}
          onSave={handleSaveNote}
          onClose={() => setNoteTarget(null)}
        />
      )}
    </div>
  )
}

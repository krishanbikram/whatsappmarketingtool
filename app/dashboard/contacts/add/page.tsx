'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { formatNepalPhone } from '@/lib/utils'
import { Loader2, UserPlus, Phone } from 'lucide-react'

interface Client { id: string; businessName: string }
interface Group { id: string; name: string }

export default function AddContactPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [clients, setClients] = useState<Client[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [showNewGroup, setShowNewGroup] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')

  const [form, setForm] = useState({
    clientId: '', groupId: '',
    name: '', phone: '', email: '',
    var1: '', var2: '', var3: '',
  })

  useEffect(() => {
    fetch('/api/clients').then(r => r.json()).then(setClients).catch(() => {})
  }, [])

  useEffect(() => {
    if (!form.clientId) return
    fetch(`/api/contacts?clientId=${form.clientId}`).then(r => r.json()).then(setGroups).catch(() => {})
  }, [form.clientId])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function createGroup() {
    if (!newGroupName.trim() || !form.clientId) return
    const res = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'group', name: newGroupName, clientId: form.clientId }),
    })
    const g = await res.json()
    if (res.ok) {
      setGroups(prev => [...prev, g])
      setForm(prev => ({ ...prev, groupId: g.id }))
      setNewGroupName('')
      setShowNewGroup(false)
      toast.success('Group created!')
    } else {
      toast.error(g.error)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.groupId) { toast.error('Please select or create a group'); return }
    setLoading(true)

    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, phone: formatNepalPhone(form.phone) }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success('Contact added!')
      setForm(prev => ({ ...prev, name: '', phone: '', email: '', var1: '', var2: '', var3: '' }))
    } finally {
      setLoading(false)
    }
  }

  const phonePreview = form.phone ? formatNepalPhone(form.phone) : ''

  return (
    <div className="animate-fade-in">
      <div style={{ borderBottom: '1px solid #27272a', background: '#0d0d0f' }} className="px-6 py-4">
        <h1 className="text-lg font-semibold text-white">Add Contact</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Add a single contact manually to a group</p>
      </div>

      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
          <div className="card space-y-4">
            <h3 className="text-sm font-semibold text-white">Select Client & Group</h3>
            <div className="form-group">
              <label className="form-label">Client *</label>
              <select value={form.clientId} onChange={e => { set('clientId', e.target.value); set('groupId', '') }} required>
                <option value="">— Select client —</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.businessName}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Contact Group *</label>
              <div className="flex gap-2">
                <select value={form.groupId} onChange={e => set('groupId', e.target.value)} style={{ flex: 1 }}>
                  <option value="">— Select group —</option>
                  {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <button type="button" onClick={() => setShowNewGroup(!showNewGroup)} className="btn btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                  + New Group
                </button>
              </div>
            </div>

            {showNewGroup && (
              <div className="flex gap-2 p-3 rounded-xl" style={{ background: '#27272a' }}>
                <input placeholder="Group name (e.g. Diwali List 2024)" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} />
                <button type="button" onClick={createGroup} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>Create</button>
              </div>
            )}
          </div>

          <div className="card space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2"><UserPlus size={16} className="text-emerald-400" /> Contact Details</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input placeholder="John Doe" value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">
                  <span className="flex items-center gap-1"><Phone size={12} /> Phone Number *</span>
                </label>
                <input placeholder="9841234567 or +9779841234567" value={form.phone} onChange={e => set('phone', e.target.value)} required />
                {phonePreview && (
                  <p className="form-hint">Will be saved as: <span className="text-emerald-400">{phonePreview}</span></p>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email (optional)</label>
              <input type="email" placeholder="john@example.com" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="form-group">
                <label className="form-label">Custom Field 1</label>
                <input placeholder="e.g. City, Tier" value={form.var1} onChange={e => set('var1', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Custom Field 2</label>
                <input placeholder="e.g. Membership" value={form.var2} onChange={e => set('var2', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Custom Field 3</label>
                <input placeholder="e.g. Discount %" value={form.var3} onChange={e => set('var3', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? <><Loader2 size={16} className="animate-spin" /> Adding...</> : 'Add Contact'}
            </button>
            <button type="submit" disabled={loading} className="btn btn-secondary">
              Add Another
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

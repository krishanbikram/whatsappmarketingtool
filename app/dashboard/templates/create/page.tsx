'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { slugifyTemplateName } from '@/lib/utils'
import { Plus, Minus, Loader2, Eye } from 'lucide-react'

interface Client { id: string; businessName: string }

export default function CreateTemplatePage() {
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(false)
  const [submitToMeta, setSubmitToMeta] = useState(true)

  const [form, setForm] = useState({
    clientId: '',
    displayName: '',
    category: 'MARKETING' as 'MARKETING' | 'UTILITY' | 'AUTHENTICATION',
    language: 'en',
    headerType: 'NONE' as 'NONE' | 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT',
    headerContent: '',
    bodyText: '',
    footerText: '',
  })

  const [variableLabels, setVariableLabels] = useState<string[]>([])
  const [buttons, setButtons] = useState<Array<{ type: string; text: string }>>([])

  useEffect(() => {
    fetch('/api/clients').then(r => r.json()).then(setClients).catch(() => {})
  }, [])

  // Count variables in body text
  const variableMatches = (form.bodyText.match(/\{\{\d+\}\}/g) || [])
  const maxVar = variableMatches.length > 0
    ? Math.max(...variableMatches.map(m => parseInt(m.replace(/[{}]/g, ''))))
    : 0

  // Adjust labels array length
  useEffect(() => {
    setVariableLabels(prev => {
      const next = [...prev]
      while (next.length < maxVar) next.push('')
      return next.slice(0, maxVar)
    })
  }, [maxVar])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function insertVariable() {
    const nextNum = maxVar + 1
    setForm(prev => ({ ...prev, bodyText: prev.bodyText + `{{${nextNum}}}` }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.clientId) { toast.error('Please select a client'); return }
    if (!form.bodyText) { toast.error('Body text is required'); return }

    setLoading(true)
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          variableCount: maxVar,
          variableLabels: variableLabels.length > 0 ? variableLabels : null,
          buttons: buttons.length > 0 ? buttons : null,
          submitToMeta,
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success(submitToMeta ? 'Template created and submitted to Meta!' : 'Template saved!')
      router.push('/dashboard/templates')
    } finally {
      setLoading(false)
    }
  }

  // Live preview — replace {{1}} etc. with sample labels
  const preview = form.bodyText.replace(/\{\{(\d+)\}\}/g, (_, n) => {
    const label = variableLabels[parseInt(n) - 1]
    return label ? `[${label}]` : `[var${n}]`
  })

  const templateName = slugifyTemplateName(form.displayName)

  return (
    <div className="animate-fade-in">
      <div style={{ borderBottom: '1px solid #27272a', background: '#0d0d0f' }} className="px-6 py-4">
        <h1 className="text-lg font-semibold text-white">Create Template</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Design a WhatsApp message template and submit to Meta for approval</p>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Details */}
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold text-white">Basic Details</h3>

              <div className="form-group">
                <label className="form-label">For Client *</label>
                <select value={form.clientId} onChange={e => set('clientId', e.target.value)} required>
                  <option value="">— Select client —</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.businessName}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Display Name *</label>
                <input placeholder="e.g. Diwali Offer 2024" value={form.displayName} onChange={e => set('displayName', e.target.value)} required />
                {form.displayName && (
                  <p className="form-hint">Template name: <span className="text-emerald-400 font-mono">{templateName}</span></p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select value={form.category} onChange={e => set('category', e.target.value as typeof form.category)}>
                    <option value="MARKETING">Marketing</option>
                    <option value="UTILITY">Utility</option>
                    <option value="AUTHENTICATION">Authentication</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Language</label>
                  <select value={form.language} onChange={e => set('language', e.target.value)}>
                    <option value="en">English</option>
                    <option value="ne">Nepali</option>
                    <option value="hi">Hindi</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold text-white">Template Content</h3>

              {/* Header */}
              <div className="form-group">
                <label className="form-label">Header Type</label>
                <select value={form.headerType} onChange={e => set('headerType', e.target.value as typeof form.headerType)}>
                  <option value="NONE">None</option>
                  <option value="TEXT">Text</option>
                  <option value="IMAGE">Image</option>
                  <option value="VIDEO">Video</option>
                </select>
              </div>
              {form.headerType === 'TEXT' && (
                <div className="form-group">
                  <label className="form-label">Header Text</label>
                  <input placeholder="Header text..." value={form.headerContent} onChange={e => set('headerContent', e.target.value)} />
                </div>
              )}

              {/* Body */}
              <div className="form-group">
                <div className="flex items-center justify-between mb-1">
                  <label className="form-label">Body Text *</label>
                  <button
                    type="button"
                    onClick={insertVariable}
                    className="btn btn-ghost"
                    style={{ padding: '4px 8px', fontSize: '12px' }}
                  >
                    <Plus size={12} /> Add Variable
                  </button>
                </div>
                <textarea
                  rows={5}
                  placeholder={`Hello {{1}},\n\nWe have a special offer for you!\nGet {{2}}% off on your next purchase. 🎉\n\nValid till: {{3}}`}
                  value={form.bodyText}
                  onChange={e => set('bodyText', e.target.value)}
                  required
                />
                {maxVar > 0 && (
                  <p className="form-hint">Variables detected: {Array.from({length: maxVar}, (_, i) => `{{${i+1}}}`).join(', ')}</p>
                )}
              </div>

              {/* Variable Labels */}
              {maxVar > 0 && (
                <div className="space-y-2">
                  <label className="form-label">Variable Labels (to remember what each is)</label>
                  {Array.from({ length: maxVar }, (_, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-emerald-400 font-mono text-sm w-10 flex-shrink-0">{`{{${i+1}}}`}</span>
                      <input
                        placeholder={`e.g. Customer Name, Offer %, Date`}
                        value={variableLabels[i] || ''}
                        onChange={e => {
                          const next = [...variableLabels]
                          next[i] = e.target.value
                          setVariableLabels(next)
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Footer */}
              <div className="form-group">
                <label className="form-label">Footer Text (optional)</label>
                <input placeholder="Reply STOP to opt out" value={form.footerText} onChange={e => set('footerText', e.target.value)} />
              </div>

              {/* Buttons */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="form-label">Buttons (optional)</label>
                  <button
                    type="button"
                    onClick={() => setButtons(prev => [...prev, { type: 'QUICK_REPLY', text: '' }])}
                    className="btn btn-ghost"
                    style={{ padding: '4px 8px', fontSize: '12px' }}
                  >
                    <Plus size={12} /> Add Button
                  </button>
                </div>
                {buttons.map((btn, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <select
                      value={btn.type}
                      onChange={e => {
                        const next = [...buttons]
                        next[i].type = e.target.value
                        setButtons(next)
                      }}
                      style={{ width: '160px', flex: 'none' }}
                    >
                      <option value="QUICK_REPLY">Quick Reply</option>
                      <option value="URL">URL Button</option>
                      <option value="PHONE_NUMBER">Call Button</option>
                    </select>
                    <input
                      placeholder="Button text"
                      value={btn.text}
                      onChange={e => {
                        const next = [...buttons]
                        next[i].text = e.target.value
                        setButtons(next)
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setButtons(prev => prev.filter((_, idx) => idx !== i))}
                      className="btn btn-danger"
                      style={{ padding: '8px', flex: 'none' }}
                    >
                      <Minus size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Submit options */}
            <div className="card space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setSubmitToMeta(!submitToMeta)}
                  className="w-10 h-6 rounded-full transition-colors relative flex-shrink-0"
                  style={{ background: submitToMeta ? '#25d366' : '#3f3f46', cursor: 'pointer' }}
                >
                  <div className="w-4 h-4 bg-white rounded-full absolute top-1 transition-all" style={{ left: submitToMeta ? '20px' : '4px' }} />
                </div>
                <span className="text-zinc-300 text-sm">Submit to Meta for approval after saving</span>
              </label>
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
              <button type="submit" disabled={loading} className="btn btn-primary">
                {loading ? <><Loader2 size={16} className="animate-spin" /> Creating...</> : submitToMeta ? 'Create & Submit to Meta' : 'Save Template'}
              </button>
            </div>
          </form>

          {/* Live Preview */}
          <div className="sticky top-6">
            <div className="card">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
                <Eye size={16} className="text-emerald-400" /> Live WhatsApp Preview
              </h3>

              {/* WA-style phone frame */}
              <div className="rounded-2xl p-4" style={{ background: '#111b21', minHeight: '300px' }}>
                {/* WA header bar */}
                <div className="flex items-center gap-2 pb-3" style={{ borderBottom: '1px solid #2a3942' }}>
                  <div className="w-8 h-8 rounded-full" style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }} />
                  <div>
                    <p className="text-white text-sm font-medium">Business Account</p>
                    <p className="text-zinc-500 text-xs">online</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {form.headerType === 'TEXT' && form.headerContent && (
                    <div className="wa-bubble" style={{ fontWeight: 700 }}>{form.headerContent}</div>
                  )}
                  {form.headerType === 'IMAGE' && (
                    <div className="wa-bubble" style={{ background: '#27272a', color: '#71717a', fontStyle: 'italic' }}>📷 [Image]</div>
                  )}

                  <div className="wa-bubble">
                    {preview || <span className="text-zinc-600 italic">Start typing your message above...</span>}
                  </div>

                  {form.footerText && (
                    <p className="text-zinc-500 text-xs px-1">{form.footerText}</p>
                  )}

                  {buttons.length > 0 && (
                    <div className="space-y-1 mt-1">
                      {buttons.map((btn, i) => (
                        <div key={i} className="rounded-xl py-2 text-center text-sm font-medium" style={{ background: '#1f2c34', color: '#25d366' }}>
                          {btn.text || 'Button text'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-zinc-600 text-xs mt-3 text-center">Variables shown as [label] or [varN]</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

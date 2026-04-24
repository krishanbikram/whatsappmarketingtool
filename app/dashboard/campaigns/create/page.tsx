'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { CheckCircle2, ChevronRight, Loader2, Rocket } from 'lucide-react'

interface Client { id: string; businessName: string }
interface Template { id: string; displayName: string; name: string; bodyText: string; variableCount: number; variableLabels: string[] | null }
interface Group { id: string; name: string; _count: { contacts: number } }

const STEPS = ['Client', 'Template', 'Contact Group', 'Variables', 'Schedule', 'Confirm']

export default function CreateCampaignPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedTemplateId = searchParams.get('templateId')

  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [launching, setLaunching] = useState(false)

  const [clients, setClients] = useState<Client[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [groups, setGroups] = useState<Group[]>([])

  const [selectedClient, setSelectedClient] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState(preselectedTemplateId || '')
  const [selectedGroup, setSelectedGroup] = useState('')
  const [variableMapping, setVariableMapping] = useState<Record<string, string>>({})
  const [scheduledAt, setScheduledAt] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [sendNow, setSendNow] = useState(true)

  const contactFields = ['name', 'phone', 'email', 'var1', 'var2', 'var3']

  useEffect(() => {
    fetch('/api/clients').then(r => r.json()).then(setClients).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedClient) return
    fetch(`/api/templates?clientId=${selectedClient}&approved=true`).then(r => r.json()).then(setTemplates).catch(() => {})
    fetch(`/api/contacts?clientId=${selectedClient}`).then(r => r.json()).then(setGroups).catch(() => {})
  }, [selectedClient])

  const currentTemplate = templates.find(t => t.id === selectedTemplate)
  const currentGroup = groups.find(g => g.id === selectedGroup)
  const currentClient = clients.find(c => c.id === selectedClient)

  function next() { setStep(s => Math.min(s + 1, STEPS.length - 1)) }
  function prev() { setStep(s => Math.max(s - 1, 0)) }

  async function handleLaunch() {
    if (!campaignName) { toast.error('Enter campaign name'); return }
    setLaunching(true)

    try {
      // Create campaign
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: campaignName,
          clientId: selectedClient,
          templateId: selectedTemplate,
          groupId: selectedGroup,
          variableMapping,
          scheduledAt: !sendNow && scheduledAt ? new Date(scheduledAt).toISOString() : null,
        }),
      })
      const campaign = await res.json()
      if (!res.ok) { toast.error(campaign.error); return }

      // Launch immediately
      if (sendNow) {
        await fetch('/api/whatsapp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ campaignId: campaign.id }),
        })
        toast.success(`Campaign launched! Sending to ${currentGroup?._count.contacts} contacts...`)
      } else {
        toast.success('Campaign scheduled!')
      }

      router.push('/dashboard/campaigns')
    } finally {
      setLaunching(false)
    }
  }

  // Preview with first contact sample
  const getPreview = () => {
    if (!currentTemplate) return ''
    let preview = currentTemplate.bodyText
    Object.entries(variableMapping).forEach(([varNum, field]) => {
      const sampleValues: Record<string, string> = { name: 'John Doe', phone: '9841234567', email: 'john@email.com', var1: 'VIP', var2: 'Gold', var3: '30' }
      preview = preview.replace(`{{${varNum}}}`, sampleValues[field] || field)
    })
    return preview
  }

  return (
    <div className="animate-fade-in">
      <div style={{ borderBottom: '1px solid #27272a', background: '#0d0d0f' }} className="px-6 py-4">
        <h1 className="text-lg font-semibold text-white">Create Campaign</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Follow the steps to set up and launch your campaign</p>
      </div>

      <div className="p-6 max-w-3xl">
        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center gap-2 flex-shrink-0">
              <div className={`step-dot ${i < step ? 'completed' : i === step ? 'active' : 'pending'}`}>
                {i < step ? <CheckCircle2 size={14} /> : i + 1}
              </div>
              <span className="text-xs" style={{ color: i === step ? '#25d366' : i < step ? '#128c7e' : '#52525b' }}>
                {label}
              </span>
              {i < STEPS.length - 1 && <ChevronRight size={14} className="text-zinc-700" />}
            </div>
          ))}
        </div>

        <div className="card min-h-48">
          {/* Step 0: Client */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 1: Select Client</h2>
              <div className="form-group">
                <label className="form-label">Client</label>
                <select value={selectedClient} onChange={e => setSelectedClient(e.target.value)}>
                  <option value="">— Select a client —</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.businessName}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* Step 1: Template */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 2: Select Template</h2>
              {templates.length === 0 ? (
                <div className="text-center py-8 text-zinc-500">
                  <p>No approved templates for this client.</p>
                  <a href="/dashboard/templates/create" className="text-emerald-400 text-sm hover:underline">Create a template →</a>
                </div>
              ) : (
                <div className="space-y-2">
                  {templates.map(t => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTemplate(t.id)}
                      className="p-4 rounded-xl cursor-pointer transition-all"
                      style={{
                        background: selectedTemplate === t.id ? 'rgba(37,211,102,0.1)' : '#27272a',
                        border: `1px solid ${selectedTemplate === t.id ? '#25d366' : '#3f3f46'}`,
                      }}
                    >
                      <p className="text-white font-medium">{t.displayName}</p>
                      <p className="text-zinc-500 text-xs mt-1 line-clamp-2">{t.bodyText}</p>
                      <p className="text-zinc-600 text-xs mt-1">{t.variableCount} variables</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Group */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 3: Select Contact Group</h2>
              {groups.length === 0 ? (
                <div className="text-center py-8 text-zinc-500">
                  <p>No contact groups for this client.</p>
                  <a href="/dashboard/contacts/add" className="text-emerald-400 text-sm hover:underline">Add contacts →</a>
                </div>
              ) : (
                <div className="space-y-2">
                  {groups.map(g => (
                    <div
                      key={g.id}
                      onClick={() => setSelectedGroup(g.id)}
                      className="p-4 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                      style={{
                        background: selectedGroup === g.id ? 'rgba(37,211,102,0.1)' : '#27272a',
                        border: `1px solid ${selectedGroup === g.id ? '#25d366' : '#3f3f46'}`,
                      }}
                    >
                      <div>
                        <p className="text-white font-medium">{g.name}</p>
                        <p className="text-zinc-500 text-xs">{g._count.contacts} contacts</p>
                      </div>
                      {selectedGroup === g.id && <CheckCircle2 size={18} className="text-emerald-400" />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Variable Mapping */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 4: Map Variables</h2>
              {currentTemplate && currentTemplate.variableCount > 0 ? (
                <>
                  <p className="text-zinc-400 text-sm">Map each template variable to a contact field:</p>
                  {Array.from({ length: currentTemplate.variableCount }, (_, i) => {
                    const varNum = String(i + 1)
                    const label = currentTemplate.variableLabels?.[i] || `Variable ${varNum}`
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <div className="text-emerald-400 font-mono text-sm w-24 flex-shrink-0">{`{{${varNum}}}`} <span className="text-zinc-500">({label})</span></div>
                        <span className="text-zinc-500">→</span>
                        <select
                          value={variableMapping[varNum] || ''}
                          onChange={e => setVariableMapping(prev => ({ ...prev, [varNum]: e.target.value }))}
                        >
                          <option value="">— Select field —</option>
                          {contactFields.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>
                    )
                  })}

                  {/* Preview */}
                  <div className="mt-4 p-4 rounded-xl" style={{ background: '#111b21' }}>
                    <p className="text-zinc-500 text-xs mb-2">Preview with sample data:</p>
                    <div className="wa-bubble">{getPreview() || currentTemplate.bodyText}</div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-zinc-500">
                  <CheckCircle2 size={32} className="mx-auto mb-2 text-emerald-400" />
                  <p>This template has no variables — no mapping needed!</p>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Schedule */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 5: Schedule</h2>
              <div className="space-y-3">
                {[true, false].map(isNow => (
                  <div
                    key={String(isNow)}
                    onClick={() => setSendNow(isNow)}
                    className="p-4 rounded-xl cursor-pointer transition-all"
                    style={{
                      background: sendNow === isNow ? 'rgba(37,211,102,0.1)' : '#27272a',
                      border: `1px solid ${sendNow === isNow ? '#25d366' : '#3f3f46'}`,
                    }}
                  >
                    <p className="text-white font-medium">{isNow ? '⚡ Send Immediately' : '📅 Schedule for Later'}</p>
                    <p className="text-zinc-500 text-xs mt-1">{isNow ? 'Campaign starts right after you confirm' : 'Pick a date and time to send'}</p>
                  </div>
                ))}
                {!sendNow && (
                  <div className="form-group">
                    <label className="form-label">Date & Time</label>
                    <input type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 5: Confirm */}
          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 6: Confirm & Launch</h2>
              <div className="form-group">
                <label className="form-label">Campaign Name *</label>
                <input placeholder="e.g. Diwali Offer October 2024" value={campaignName} onChange={e => setCampaignName(e.target.value)} />
              </div>

              <div className="p-4 rounded-xl space-y-3" style={{ background: '#27272a' }}>
                <h3 className="text-sm font-semibold text-zinc-300">Summary</h3>
                {[
                  ['Client', currentClient?.businessName || '—'],
                  ['Template', currentTemplate?.displayName || '—'],
                  ['Contact Group', currentGroup ? `${currentGroup.name} (${currentGroup._count.contacts} contacts)` : '—'],
                  ['Schedule', sendNow ? 'Send Immediately' : scheduledAt ? new Date(scheduledAt).toLocaleString() : '—'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-sm">
                    <span className="text-zinc-500">{k}</span>
                    <span className="text-white">{v}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={handleLaunch}
                disabled={launching || !campaignName}
                className="btn btn-primary w-full"
                style={{ padding: '14px', fontSize: '15px' }}
              >
                {launching ? <><Loader2 size={18} className="animate-spin" /> Launching...</> : <><Rocket size={18} /> Launch Campaign</>}
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <button onClick={prev} disabled={step === 0} className="btn btn-secondary">
            ← Back
          </button>
          {step < STEPS.length - 1 && (
            <button
              onClick={next}
              disabled={
                (step === 0 && !selectedClient) ||
                (step === 1 && !selectedTemplate) ||
                (step === 2 && !selectedGroup)
              }
              className="btn btn-primary"
            >
              Next Step →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

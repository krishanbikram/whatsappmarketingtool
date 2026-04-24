'use client'

import { useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { toast } from 'sonner'
import Papa from 'papaparse'
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, Loader2, AlertTriangle } from 'lucide-react'

interface ParsedRow { name: string; phone: string; var1?: string; var2?: string; var3?: string; email?: string }
interface PreviewStats { total: number; valid: ParsedRow[]; invalid: string[] }

export default function CsvUploadPage() {
  const router = useRouter()
  const params = useParams()
  const groupId = params.groupId as string

  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState<PreviewStats | null>(null)
  const [fileName, setFileName] = useState('')
  const [uploading, setUploading] = useState(false)

  function parseFile(file: File) {
    setFileName(file.name)

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rows = result.data as any[]
        const valid: ParsedRow[] = []
        const invalid: string[] = []

        rows.forEach((row, i) => {
          const name = row.name || row.Name || row.NAME || ''
          const phone = String(row.phone || row.Phone || row.PHONE || row.mobile || row.Mobile || '')

          if (!name || !phone) {
            invalid.push(`Row ${i + 2}: missing name or phone`)
          } else {
            valid.push({
              name: String(name),
              phone: String(phone),
              email: row.email || row.Email || '',
              var1: row.var1 || row.Var1 || row.VAR1 || '',
              var2: row.var2 || row.Var2 || row.VAR2 || '',
              var3: row.var3 || row.Var3 || row.VAR3 || '',
            })
          }
        })

        setPreview({ total: rows.length, valid, invalid })
      },
      error: () => toast.error('Failed to parse file'),
    })
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) parseFile(file)
  }, [])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) parseFile(file)
  }

  async function handleImport() {
    if (!preview?.valid.length) return
    setUploading(true)

    try {
      const res = await fetch('/api/contacts/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId, contacts: preview.valid }),
      })
      const data = await res.json()

      if (!res.ok) { toast.error(data.error); return }

      toast.success(`Imported ${data.imported} contacts! Skipped: ${data.skipped}`)
      router.push(`/dashboard/contacts/${groupId}`)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="animate-fade-in">
      <div style={{ borderBottom: '1px solid #27272a', background: '#0d0d0f' }} className="px-6 py-4">
        <h1 className="text-lg font-semibold text-white">Bulk Upload Contacts</h1>
        <p className="text-zinc-500 text-xs mt-0.5">Upload a CSV file to import contacts into this group</p>
      </div>

      <div className="p-6 space-y-6 max-w-3xl">
        {/* Format Guide */}
        <div className="card" style={{ borderColor: '#25d36640' }}>
          <h3 className="text-sm font-semibold text-emerald-400 mb-3">📋 Required CSV Format</h3>
          <div className="table-container" style={{ border: '1px solid #3f3f46' }}>
            <table style={{ fontSize: '13px' }}>
              <thead>
                <tr>
                  <th>name</th><th>phone</th><th>email</th><th>var1</th><th>var2</th><th>var3</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>John Doe</td><td>9841234567</td><td>john@email.com</td><td>VIP</td><td>Gold</td><td>30</td>
                </tr>
                <tr>
                  <td>Jane Smith</td><td>9779851234567</td><td></td><td>Regular</td><td>Silver</td><td>15</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-zinc-500 text-xs mt-2">* <strong>name</strong> and <strong>phone</strong> are required. Phone can be: 9841234567 or +9779841234567</p>
        </div>

        {/* Upload Area */}
        <div
          className={`rounded-xl border-2 border-dashed p-12 text-center cursor-pointer transition-all ${dragging ? 'border-emerald-400 bg-emerald-400/5' : 'border-zinc-700 hover:border-zinc-500'}`}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('csv-input')?.click()}
        >
          <input id="csv-input" type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFileChange} />
          <FileSpreadsheet size={48} className="mx-auto mb-4 text-zinc-600" />
          {fileName ? (
            <p className="text-emerald-400 font-medium">{fileName}</p>
          ) : (
            <>
              <p className="text-white font-medium mb-1">Drop your CSV file here</p>
              <p className="text-zinc-500 text-sm">or click to browse — accepts .csv, .xlsx, .xls</p>
            </>
          )}
          <button type="button" className="btn btn-secondary mt-4" onClick={e => { e.stopPropagation(); document.getElementById('csv-input')?.click() }}>
            <Upload size={14} /> Browse File
          </button>
        </div>

        {/* Preview */}
        {preview && (
          <div className="card space-y-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-white">📊 Preview</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl" style={{ background: '#27272a' }}>
                <p className="text-2xl font-bold text-white">{preview.total}</p>
                <p className="text-zinc-500 text-xs">Total Rows</p>
              </div>
              <div className="text-center p-4 rounded-xl" style={{ background: 'rgba(37,211,102,0.1)' }}>
                <p className="text-2xl font-bold text-emerald-400">{preview.valid.length}</p>
                <p className="text-zinc-500 text-xs">Valid Contacts</p>
              </div>
              <div className="text-center p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)' }}>
                <p className="text-2xl font-bold text-red-400">{preview.invalid.length}</p>
                <p className="text-zinc-500 text-xs">Invalid / Skipped</p>
              </div>
            </div>

            {preview.invalid.length > 0 && (
              <div className="p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <p className="text-red-400 text-xs font-medium flex items-center gap-1 mb-2">
                  <AlertTriangle size={12} /> Invalid rows (will be skipped):
                </p>
                {preview.invalid.slice(0, 5).map((err, i) => (
                  <p key={i} className="text-red-300 text-xs">{err}</p>
                ))}
                {preview.invalid.length > 5 && <p className="text-red-400 text-xs">...and {preview.invalid.length - 5} more</p>}
              </div>
            )}

            {/* Sample data */}
            {preview.valid.length > 0 && (
              <div>
                <p className="text-zinc-500 text-xs mb-2">First 3 contacts to be imported:</p>
                <div className="table-container">
                  <table style={{ fontSize: '13px' }}>
                    <thead><tr><th>Name</th><th>Phone</th><th>Var1</th><th>Var2</th><th>Var3</th></tr></thead>
                    <tbody>
                      {preview.valid.slice(0, 3).map((c, i) => (
                        <tr key={i}>
                          <td className="flex items-center gap-1"><CheckCircle2 size={12} className="text-emerald-400" /> {c.name}</td>
                          <td>{c.phone}</td><td>{c.var1}</td><td>{c.var2}</td><td>{c.var3}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button type="button" onClick={() => { setPreview(null); setFileName('') }} className="btn btn-secondary">
                <XCircle size={14} /> Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={uploading || preview.valid.length === 0}
                className="btn btn-primary"
              >
                {uploading
                  ? <><Loader2 size={14} className="animate-spin" /> Importing...</>
                  : <><CheckCircle2 size={14} /> Import {preview.valid.length} Contacts</>
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

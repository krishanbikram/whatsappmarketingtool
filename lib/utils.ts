import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format Nepal phone numbers → 9779841234567
export function formatNepalPhone(phone: string): string {
  let clean = phone.replace(/\D/g, '')
  if (clean.startsWith('977')) return clean
  if (clean.startsWith('0')) clean = clean.slice(1)
  return '977' + clean
}

// Display format: +977-984-1234567
export function displayPhone(phone: string): string {
  const formatted = formatNepalPhone(phone)
  if (formatted.length === 12) {
    return `+${formatted.slice(0, 3)}-${formatted.slice(3, 6)}-${formatted.slice(6)}`
  }
  return '+' + formatted
}

// Slugify template names: "Diwali Offer 2024" → "diwali_offer_2024"
export function slugifyTemplateName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s_]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 60)
}

// Truncate text
export function truncate(str: string, n: number) {
  return str.length > n ? str.slice(0, n - 1) + '…' : str
}

// Format numbers with commas
export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(n)
}

// Delivery rate percentage
export function deliveryRate(sent: number, delivered: number): string {
  if (sent === 0) return '0%'
  return ((delivered / sent) * 100).toFixed(1) + '%'
}

// Status colors
export const statusColors: Record<string, string> = {
  ACTIVE: 'text-emerald-400 bg-emerald-400/10',
  INACTIVE: 'text-zinc-400 bg-zinc-400/10',
  SUSPENDED: 'text-red-400 bg-red-400/10',
  APPROVED: 'text-emerald-400 bg-emerald-400/10',
  PENDING: 'text-amber-400 bg-amber-400/10',
  REJECTED: 'text-red-400 bg-red-400/10',
  PAUSED: 'text-zinc-400 bg-zinc-400/10',
  DISABLED: 'text-zinc-500 bg-zinc-500/10',
  DRAFT: 'text-zinc-400 bg-zinc-400/10',
  QUEUED: 'text-blue-400 bg-blue-400/10',
  RUNNING: 'text-emerald-400 bg-emerald-400/10',
  COMPLETED: 'text-purple-400 bg-purple-400/10',
  FAILED: 'text-red-400 bg-red-400/10',
}

// Time ago
export function timeAgo(date: Date | string): string {
  const d = new Date(date)
  const now = new Date()
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

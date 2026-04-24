import Sidebar from '@/components/layout/Sidebar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen" style={{ background: '#09090b' }}>
      <Sidebar />
      <main
        className="flex-1 overflow-auto transition-all duration-300"
        style={{ marginLeft: '240px' }}
      >
        {children}
      </main>
    </div>
  )
}

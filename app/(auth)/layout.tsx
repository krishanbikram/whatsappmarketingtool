export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{
      background: 'radial-gradient(ellipse at 50% 0%, rgba(37,211,102,0.08) 0%, #09090b 60%)'
    }}>
      {children}
    </div>
  )
}

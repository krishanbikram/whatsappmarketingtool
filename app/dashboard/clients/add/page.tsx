import Header from '@/components/layout/Header'
import ClientForm from '@/components/clients/ClientForm'

export default function AddClientPage() {
  return (
    <div className="animate-fade-in">
      <Header title="Add Client" subtitle="Register a new client for bulk WhatsApp marketing" />
      <div className="p-6">
        <ClientForm />
      </div>
    </div>
  )
}

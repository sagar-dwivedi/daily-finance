import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

// Placeholder until the dashboard reads balances through the API client.
function Home() {
  return (
    <main className="p-8">
      <h1 className="text-4xl font-bold">Daily Finance</h1>
      <p className="mt-4 text-lg">Dashboard coming soon.</p>
    </main>
  )
}

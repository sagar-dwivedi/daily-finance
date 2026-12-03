import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            Daily Finance
          </Link>
          <div className="flex gap-6 text-sm font-medium text-slate-600">
            <Link
              to="/"
              className="hover:text-slate-900"
              activeOptions={{ exact: true }}
              activeProps={{ className: 'text-slate-900' }}
            >
              Dashboard
            </Link>
            <Link
              to="/transactions"
              className="hover:text-slate-900"
              activeProps={{ className: 'text-slate-900' }}
            >
              Transactions
            </Link>
            <Link
              to="/transactions/new"
              className="hover:text-slate-900"
              activeProps={{ className: 'text-slate-900' }}
            >
              New
            </Link>
            <Link
              to="/accounts"
              className="hover:text-slate-900"
              activeProps={{ className: 'text-slate-900' }}
            >
              Accounts
            </Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  )
}

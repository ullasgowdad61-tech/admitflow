import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { UNIVERSITY } from '../data/content'
import AdmitraAI from './AdmitraAI'

const PUBLIC_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/process', label: 'Admission Process' },
  { to: '/eligibility', label: 'Eligibility' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact Us' },
]

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <img
        src="/reva-logo.jpg"
        alt="REVA University logo"
        className="h-10 w-auto rounded-md bg-white object-contain px-1 py-0.5 ring-1 ring-orange-100"
      />
      <span className="leading-tight">
        <span className="block text-lg font-extrabold tracking-tight text-navy">
          Admit<span className="text-brand">Flow</span>
        </span>
        {!compact && (
          <span className="block text-[11px] font-medium text-gray-500">
            {UNIVERSITY.name} · Admissions {new Date().getFullYear()}
          </span>
        )}
      </span>
    </Link>
  )
}

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col bg-warm">
      <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {PUBLIC_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-full px-3 py-2 text-sm font-semibold transition ${
                    isActive ? 'bg-brand text-white' : 'text-navy hover:bg-brand-light'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link
                  to={
                    profile?.role === 'admin'
                      ? '/admin'
                      : profile?.role === 'officer'
                        ? '/officer'
                        : '/student'
                  }
                  className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-sidebar"
                >
                  My Dashboard
                </Link>
                <button
                  onClick={handleSignOut}
                  className="rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold text-navy hover:bg-brand-light"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold text-navy hover:bg-brand-light"
                >
                  Student Login
                </Link>
                <Link
                  to="/staff-login"
                  className="rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold text-navy hover:bg-brand-light"
                >
                  Staff Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-brand-deep px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand"
                >
                  Apply Now
                </Link>
              </>
            )}
          </div>
          <button
            className="rounded-lg p-2 text-navy hover:bg-brand-light lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {menuOpen && (
          <nav className="border-t border-orange-100 bg-white px-4 py-3 lg:hidden" aria-label="Mobile navigation">
            <div className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2 text-sm font-semibold ${
                      isActive ? 'bg-brand text-white' : 'text-navy hover:bg-brand-light'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-wrap gap-2">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold text-navy">
                  Student Login
                </Link>
                <Link to="/staff-login" onClick={() => setMenuOpen(false)} className="rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold text-navy">
                  Staff Login
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="rounded-full bg-brand-deep px-4 py-2 text-sm font-semibold text-white">
                  Apply Now
                </Link>
              </div>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-navy text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/reva-logo.jpg"
                alt="REVA University logo"
                className="h-10 w-auto rounded-md bg-white object-contain px-1 py-0.5"
              />
              <span className="text-lg font-extrabold">
                Admit<span className="text-brand">Flow</span>
              </span>
            </div>
            <p className="mt-3 text-sm text-orange-100/80">
              Your Journey to Higher Education Starts Here. Online admissions for{' '}
              {UNIVERSITY.name}, {UNIVERSITY.city}.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-orange-300">Admissions</h3>
            <ul className="mt-3 space-y-2 text-sm text-orange-100/80">
              <li><Link className="hover:text-white" to="/programmes">Available Programmes</Link></li>
              <li><Link className="hover:text-white" to="/process">Admission Process</Link></li>
              <li><Link className="hover:text-white" to="/eligibility">Eligibility</Link></li>
              <li><Link className="hover:text-white" to="/faqs">FAQs</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-orange-300">Portals</h3>
            <ul className="mt-3 space-y-2 text-sm text-orange-100/80">
              <li><Link className="hover:text-white" to="/register">Student Registration</Link></li>
              <li><Link className="hover:text-white" to="/login">Student Login</Link></li>
              <li><Link className="hover:text-white" to="/staff-login">Staff Login</Link></li>
              <li><Link className="hover:text-white" to="/student/track">Track Application</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-orange-300">Helpdesk</h3>
            <ul className="mt-3 space-y-2 text-sm text-orange-100/80">
              <li>{UNIVERSITY.email}</li>
              <li>{UNIVERSITY.phone} ({UNIVERSITY.helpdeskHours})</li>
              <li>{UNIVERSITY.helpdeskOffice}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-orange-100/60">
          AdmitFlow · {UNIVERSITY.name}, {UNIVERSITY.city} · Admissions 2026–27 · Programme
          eligibility, fees and deadlines are administrator-configured and official only after
          verification by the university.
        </div>
      </footer>

      <AdmitraAI />
    </div>
  )
}

export interface SidebarLink {
  to: string
  label: string
  icon: ReactNode
}

export function DashboardLayout({
  title,
  links,
  children,
}: {
  title: string
  links: SidebarLink[]
  children: ReactNode
}) {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-sidebar text-white">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-4">
        <img
          src="/reva-logo.jpg"
          alt="REVA University logo"
          className="h-9 w-auto rounded-md bg-white object-contain px-1 py-0.5"
        />
        <div className="leading-tight">
          <p className="text-base font-extrabold">
            Admit<span className="text-brand">Flow</span>
          </p>
          <p className="text-[11px] text-orange-200/70">{title}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to.split('/').length <= 2}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive ? 'bg-brand text-white' : 'text-orange-100/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {l.icon}
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 px-4 py-4">
        <p className="truncate text-sm font-semibold">{profile?.fullName ?? user?.email}</p>
        <p className="truncate text-xs text-orange-200/70">
          {user?.email} · {profile?.role ?? '—'}
        </p>
        <button
          onClick={handleSignOut}
          className="mt-3 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-warm">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72">{sidebar}</aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-orange-100 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <button
            className="rounded-lg p-2 text-navy hover:bg-brand-light lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <h1 className="text-lg font-extrabold text-navy">{title}</h1>
          <span className="ml-auto hidden text-xs font-medium text-gray-500 sm:block">
            {UNIVERSITY.name} · Admissions 2026–27
          </span>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  )
}

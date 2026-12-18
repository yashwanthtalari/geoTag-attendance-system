import { useState } from 'react'
import { Bell, BookOpen, CalendarDays, CheckCircle2, ChevronDown, ClipboardCheck, HelpCircle, LayoutDashboard, MapPin, Menu, RotateCcw, Settings, ShieldCheck, UserRound, UsersRound, X } from 'lucide-react'
import { FacultyDashboard } from './components/FacultyDashboard'
import { StudentPortal } from './components/StudentPortal'
import { ConnectionStatus } from './components/ConnectionStatus'
import { useApp } from './store'
import type { FacultyView } from './types'

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}>
    <span className="brand-mark"><MapPin size={22} strokeWidth={2.5} /><CheckCircle2 className="brand-check" size={13} strokeWidth={3} /></span>
    {!compact && <><span className="brand-name">geotag<span>.</span></span><span className="brand-tag">ATTENDANCE</span></>}
  </div>
}

const navItems: { id: FacultyView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sessions', label: 'Class sessions', icon: CalendarDays },
  { id: 'reviews', label: 'Review queue', icon: ClipboardCheck },
  { id: 'roster', label: 'Student roster', icon: UsersRound },
]

export default function App() {
  const { role, setRole, facultyView, setFacultyView, records, resetDemo, toasts, dismissToast, notify } = useApp()
  const [mobileNav, setMobileNav] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const reviewCount = records.filter(record => record.status === 'review').length

  const changeRole = () => {
    setRole(role === 'faculty' ? 'student' : 'faculty')
    setProfileOpen(false)
    setMobileNav(false)
  }

  if (role === 'student') {
    return <div className="student-app-shell">
      <StudentPortal onSwitchRole={changeRole} />
      <Toasts />
    </div>
  }

  return <div className="app-shell">
    {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top">
        <Brand />
        <button className="sidebar-close icon-button" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={20} /></button>
      </div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace-switch" aria-label="Demo institution workspace">
        <span className="workspace-avatar">DE</span>
        <span><strong>Demo institution</strong><small>Computer Science</small></span>
      </div>
      <nav className="main-nav" aria-label="Faculty navigation">
        <div className="nav-section-label">MENU</div>
        {navItems.map(item => <button key={item.id} className={`nav-item ${facultyView === item.id ? 'active' : ''}`} onClick={() => { setFacultyView(item.id); setMobileNav(false) }}>
          <item.icon size={19} strokeWidth={1.8} />
          <span>{item.label}</span>
          {item.id === 'reviews' && reviewCount > 0 && <span className="nav-count">{reviewCount}</span>}
        </button>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="privacy-card">
        <span className="privacy-icon"><ShieldCheck size={20} /></span>
        <strong>Privacy comes first</strong>
        <p>Location is used only during check-in. Never in the background.</p>
        <button onClick={() => notify('This prototype collects evidence only when you tap check-in.', 'info')}>How GeoTag works <span>↗</span></button>
      </div>
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={() => notify('Help center: support@northstar.example', 'info')}><HelpCircle size={19} /><span>Help & support</span></button>
        <button className="nav-item" onClick={() => notify('Workspace settings are ready for institution configuration.', 'info')}><Settings size={19} /><span>Settings</span></button>
      </div>
      <div className="sidebar-user">
        <div className="avatar avatar-photo">SM</div>
        <div><strong>Faculty demo</strong><small>Sample account</small></div>
        <button className="icon-button" aria-label="Open account menu" onClick={() => setProfileOpen(!profileOpen)}><ChevronDown size={16} /></button>
        {profileOpen && <div className="profile-menu sidebar-profile-menu">
          <button onClick={changeRole}><UserRound size={16} /> Switch to student view</button>
          <button onClick={() => { resetDemo(); setProfileOpen(false) }}><RotateCcw size={16} /> Reset demo data</button>
        </div>}
      </div>
    </aside>

    <main className="main-shell">
      <header className="topbar">
        <div className="topbar-mobile-brand"><button className="icon-button" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={22} /></button><Brand /></div>
        <div className="breadcrumb"><BookOpen size={16} /><span>Computer Science</span><span className="breadcrumb-separator">/</span><strong>{navItems.find(item => item.id === facultyView)?.label}</strong></div>
        <div className="topbar-actions">
          <ConnectionStatus />
          <span className="prototype-badge"><span /> PROTOTYPE</span>
          <div className="notification-wrap">
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={20} /><span /></button>
            {notificationsOpen && <div className="notification-popover">
              <div className="popover-title"><strong>Notifications</strong><span>{reviewCount} new</span></div>
              <div className="notification-entry"><span className="notification-dot" /><div><strong>{reviewCount} check-ins need review</strong><p>CS 301 · Data Structures & Algorithms</p><small>Just now</small></div></div>
              <button className="popover-action" onClick={() => { setFacultyView('reviews'); setNotificationsOpen(false) }}>Open review queue</button>
            </div>}
          </div>
          <div className="topbar-avatar avatar">SM</div>
        </div>
      </header>
      <div className="page-container"><FacultyDashboard /></div>
      <footer className="app-footer"><span>GeoTag Attendance · Local prototype</span><span><ShieldCheck size={13} /> Demo data stays on this device</span></footer>
    </main>
    <Toasts />
  </div>

  function Toasts() {
    return <div className="toast-region" aria-live="polite">{toasts.map(toast => <div className={`toast toast-${toast.kind}`} key={toast.id}>
      {toast.kind === 'success' ? <CheckCircle2 size={19} /> : toast.kind === 'error' ? <X size={19} /> : <Bell size={19} />}
      <span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => dismissToast(toast.id)}><X size={15} /></button>
    </div>)}</div>
  }
}

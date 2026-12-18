import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { courses, currentStudent, initialRecords, initialRosters, initialSessions } from './data'
import { evaluateCheckIn } from './lib/attendance'
import type { AttendanceRecord, CheckInInput, CheckInResult, ClassSession, Course, FacultyView, NewSession, Role, SessionStatus, StudentRosterEntry, ToastMessage } from './types'

interface AppContextValue {
  role: Role
  setRole: (role: Role) => void
  facultyView: FacultyView
  setFacultyView: (view: FacultyView) => void
  courses: Course[]
  sessions: ClassSession[]
  records: AttendanceRecord[]
  rosters: Record<string, StudentRosterEntry[]>
  currentStudent: typeof currentStudent
  createSession: (input: NewSession) => void
  importRoster: (courseId: string, students: StudentRosterEntry[]) => void
  updateSessionStatus: (id: string, status: SessionStatus) => void
  submitAttendance: (input: CheckInInput) => CheckInResult
  reviewAttendance: (recordId: string, outcome: 'recorded' | 'retry', note: string) => void
  requestCorrection: (recordId: string, appeal: string) => void
  resetDemo: () => void
  toasts: ToastMessage[]
  notify: (message: string, kind?: ToastMessage['kind']) => void
  dismissToast: (id: number) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function load<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as T : fallback
  } catch { return fallback }
}

function loadRosters() {
  const saved = load<Record<string, StudentRosterEntry[]>>('geotag-rosters', initialRosters)
  return load('geotag-roster-imported', false) ? saved : initialRosters
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>(() => load('geotag-role', 'faculty'))
  const [facultyView, setFacultyView] = useState<FacultyView>('overview')
  const [sessions, setSessions] = useState<ClassSession[]>(() => load('geotag-sessions', initialSessions))
  const [records, setRecords] = useState<AttendanceRecord[]>(() => load('geotag-records', initialRecords))
  const [rosters, setRosters] = useState<Record<string, StudentRosterEntry[]>>(loadRosters)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => { localStorage.setItem('geotag-role', JSON.stringify(role)) }, [role])
  useEffect(() => { localStorage.setItem('geotag-sessions', JSON.stringify(sessions)) }, [sessions])
  useEffect(() => { localStorage.setItem('geotag-records', JSON.stringify(records)) }, [records])
  useEffect(() => { localStorage.setItem('geotag-rosters', JSON.stringify(rosters)) }, [rosters])

  const notify = (message: string, kind: ToastMessage['kind'] = 'success') => {
    const id = Date.now()
    setToasts(items => [...items, { id, message, kind }])
    window.setTimeout(() => setToasts(items => items.filter(item => item.id !== id)), 3800)
  }

  const createSession = (input: NewSession) => {
    const course = courses.find(item => item.id === input.courseId) ?? courses[0]
    const end = new Date(Date.now() + input.durationMinutes * 60_000)
    const session: ClassSession = {
      id: `session-${Date.now()}`,
      courseId: input.courseId,
      location: input.location || course.room,
      latitude: input.latitude,
      longitude: input.longitude,
      radius: input.radius,
      startTime: 'Now',
      endTime: end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      graceMinutes: input.graceMinutes,
      status: 'live',
    }
    setSessions(items => [session, ...items.map(item => item.courseId === input.courseId && item.status === 'live' ? { ...item, status: 'ended' as const } : item)])
    notify(`Attendance started for ${course.code}`)
  }

  const submitAttendance = (input: CheckInInput): CheckInResult => {
    const session = sessions.find(item => item.id === input.sessionId)
    if (!session) return { status: 'retry', title: 'Session unavailable', message: 'This class session is no longer available. Please refresh and try again.' }
    const student = (rosters[session.courseId] ?? []).find(item => item.rollNumber.trim().toLowerCase() === currentStudent.rollNumber.toLowerCase())
    if (!student) return { status: 'retry', title: 'Student not on roster', message: 'Your roll number is not in this class roster. Ask your faculty to check the uploaded list.' }
    const evaluation = evaluateCheckIn(session, input)
    const existing = records.find(record => record.sessionId === input.sessionId && record.rollNumber.toLowerCase() === student.rollNumber.toLowerCase())
    const record: AttendanceRecord = {
      id: existing?.id ?? `record-${Date.now()}`,
      sessionId: input.sessionId,
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.rollNumber,
      timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      status: evaluation.status,
      distance: evaluation.distance,
      accuracy: input.accuracy,
      verification: evaluation.status === 'pending' ? 'pending' : 'automatic',
      reason: evaluation.reason,
      selfie: input.selfie,
    }
    setRecords(items => existing ? items.map(item => item.id === existing.id ? record : item) : [record, ...items])
    return { ...evaluation, record }
  }

  const value = useMemo<AppContextValue>(() => ({
    role, setRole, facultyView, setFacultyView, courses, sessions, records, rosters, currentStudent,
    createSession,
    importRoster: (courseId, students) => {
      localStorage.setItem('geotag-roster-imported', 'true')
      setRosters(items => ({ ...items, [courseId]: students }))
      notify(`Imported ${students.length} students for ${courses.find(course => course.id === courseId)?.code ?? 'class'}`)
    },
    updateSessionStatus: (id, status) => {
      setSessions(items => items.map(item => item.id === id ? { ...item, status } : status === 'live' && item.status === 'live' ? { ...item, status: 'ended' as const } : item))
      notify(status === 'ended' ? 'Attendance session closed' : status === 'live' ? 'Attendance session started' : 'Attendance session updated', 'info')
    },
    submitAttendance,
    reviewAttendance: (recordId, outcome, note) => {
      setRecords(items => items.map(item => item.id === recordId ? { ...item, status: outcome, reviewNote: note, verification: 'manual', reason: outcome === 'recorded' ? 'Confirmed by faculty' : 'Faculty requested another attempt' } : item))
      notify(outcome === 'recorded' ? 'Attendance confirmed and audit note saved' : 'Student asked to try again', 'info')
    },
    requestCorrection: (recordId, appeal) => {
      setRecords(items => items.map(item => item.id === recordId ? { ...item, appeal, status: 'review' } : item))
      notify('Correction request sent to your faculty')
    },
    resetDemo: () => {
      setSessions(initialSessions)
      setRecords(initialRecords)
      setRosters(initialRosters)
      localStorage.removeItem('geotag-roster-imported')
      notify('Demo data restored', 'info')
    },
    toasts, notify, dismissToast: id => setToasts(items => items.filter(item => item.id !== id)),
  }), [role, facultyView, sessions, records, rosters, toasts])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used within AppProvider')
  return value
}

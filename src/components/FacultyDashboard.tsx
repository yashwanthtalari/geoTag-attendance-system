import { useRef, useState, type FormEvent } from 'react'
import { AlertCircle, ArrowRight, CalendarDays, Check, CheckCircle2, ChevronRight, CircleDashed, Clock3, Download, FileCheck2, Filter, Info, LocateFixed, MapPin, MoreHorizontal, Plus, Search, Send, ShieldCheck, TimerReset, Upload, UserCheck, UsersRound, X, Sparkles } from 'lucide-react'
import { useApp } from '../store'
import { parseRosterCsv, rosterTemplateCsv } from '../lib/roster'
import { initialSessions } from '../data'
import type { AttendanceRecord, ClassSession, NewSession } from '../types'

const avatarColors = ['avatar-0', 'avatar-1', 'avatar-2', 'avatar-3', 'avatar-4']
const initials = (name: string) => name.split(' ').map(part => part[0]).slice(0, 2).join('')
const avatarClass = (id: string) => avatarColors[id.split('').reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % avatarColors.length]

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = { recorded: 'Recorded', review: 'Needs review', retry: 'Try again', pending: 'Pending', absent: 'Absent', live: 'Live now', scheduled: 'Scheduled', ended: 'Ended', 'not-checked': 'Not checked in' }
  return <span className={`status-badge ${status}`}>
    {status === 'recorded' && <CheckCircle2 size={11} />}
    {status === 'review' && <AlertCircle size={11} />}
    {status === 'retry' && <TimerReset size={11} />}
    {status === 'pending' && <CircleDashed size={11} />}
    {labels[status] ?? status}
  </span>
}

function StudentIdentity({ record }: { record: Pick<AttendanceRecord, 'studentId' | 'studentName' | 'rollNumber'> }) {
  return <div className="student-cell"><span className={`avatar ${avatarClass(record.studentId)}`}>{initials(record.studentName)}</span><div><strong>{record.studentName}</strong><small>{record.rollNumber}</small></div></div>
}

export function FacultyDashboard() {
  const { courses, sessions, records, rosters, importRoster, facultyView, setFacultyView, createSession, updateSessionStatus, reviewAttendance, notify } = useApp()
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null)
  const [reviewOutcome, setReviewOutcome] = useState<'recorded' | 'retry'>('recorded')
  const [reviewNote, setReviewNote] = useState('')
  const [search, setSearch] = useState('')
  const [rosterFilter, setRosterFilter] = useState('all')
  const [sessionFilter, setSessionFilter] = useState('all')
  const [reviewFilter, setReviewFilter] = useState('all')
  const [importCourseId, setImportCourseId] = useState('cs301')
  const [assistantQuestion, setAssistantQuestion] = useState('')
  const [assistantAnswer, setAssistantAnswer] = useState('')
  const rosterFileInput = useRef<HTMLInputElement>(null)
  const [newSession, setNewSession] = useState<NewSession>({ courseId: 'cs301', location: courses[0].room, latitude: 17.4065, longitude: 78.4772, radius: 75, durationMinutes: 50, graceMinutes: 10 })

  const liveSession = sessions.find(session => session.status === 'live')
  const liveCourse = courses.find(course => course.id === liveSession?.courseId) ?? courses[0]
  const liveRecords = records.filter(record => record.sessionId === liveSession?.id)
  const recorded = liveRecords.filter(record => record.status === 'recorded').length
  const pending = liveRecords.filter(record => record.status === 'pending').length
  const reviews = records.filter(record => record.status === 'review')
  const courseRoster = rosters[liveCourse.id] ?? []
  const rosterTotal = courseRoster.length || liveCourse.studentCount
  const attendanceRate = Math.round(recorded / Math.max(1, rosterTotal) * 100)
  const roster = courseRoster.map(student => liveRecords.find(record => record.rollNumber.toLowerCase() === student.rollNumber.toLowerCase()) ?? ({
    id: `missing-${student.id}`, sessionId: liveSession?.id ?? '', studentId: student.id, studentName: student.name, rollNumber: student.rollNumber, timestamp: '—', status: 'not-checked', distance: 0, accuracy: 0, verification: 'pending',
  } satisfies AttendanceRecord))
  const filteredRoster = roster.filter(record => {
    const matchesSearch = `${record.studentName} ${record.rollNumber}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (rosterFilter === 'all' || record.status === rosterFilter)
  })
  const filteredSessions = sessions.filter(session => sessionFilter === 'all' || session.status === sessionFilter)
  const filteredReviews = reviews.filter(record => reviewFilter === 'all' || (reviewFilter === 'appeals' ? Boolean(record.appeal) : record.reason?.toLowerCase().includes(reviewFilter)))

  const openReview = (record: AttendanceRecord, outcome: 'recorded' | 'retry' = 'recorded') => {
    setSelectedRecord(record)
    setReviewOutcome(outcome)
    setReviewNote('')
  }

  const submitReview = (event: FormEvent) => {
    event.preventDefault()
    if (!selectedRecord || !reviewNote.trim()) return
    reviewAttendance(selectedRecord.id, reviewOutcome, reviewNote.trim())
    setSelectedRecord(null)
  }

  const exportRoster = () => {
    const rows = [['Student name', 'Roll number', 'Course', 'Status', 'Check-in time', 'Distance (m)', 'GPS accuracy (m)', 'Decision'], ...roster.map(record => [record.studentName, record.rollNumber, liveCourse.code, record.status, record.timestamp, String(record.distance), String(record.accuracy), record.verification])]
    const csv = rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${liveCourse.code.replace(' ', '-')}-attendance.csv`
    link.click()
    URL.revokeObjectURL(url)
    notify('Attendance register exported as CSV')
  }

  const importRosterFile = async (file?: File) => {
    if (!file) return
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Please choose a CSV roster file.')
      const students = parseRosterCsv(await file.text(), importCourseId)
      if ((rosters[importCourseId] ?? []).length && !window.confirm(`Replace the current ${courses.find(course => course.id === importCourseId)?.code ?? ''} roster with ${students.length} students?`)) return
      importRoster(importCourseId, students)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not read that roster file.', 'error')
    } finally {
      if (rosterFileInput.current) rosterFileInput.current.value = ''
    }
  }

  const downloadRosterTemplate = () => {
    const url = URL.createObjectURL(new Blob([rosterTemplateCsv()], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'student-roster-template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const useDeviceLocation = () => {
    if (!navigator.geolocation) { notify('This device cannot provide a location reading.', 'error'); return }
    navigator.geolocation.getCurrentPosition(position => {
      setNewSession(current => ({ ...current, latitude: position.coords.latitude, longitude: position.coords.longitude }))
      notify('Class geofence coordinates updated from this device.')
    }, () => notify('Could not read this device location. Enter the approved coordinates manually.', 'error'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 })
  }

  const answerAssistant = (event: FormEvent) => {
    event.preventDefault()
    const question = assistantQuestion.toLowerCase()
    const reviewCount = liveRecords.filter(record => record.status === 'review').length
    const pendingCount = liveRecords.filter(record => record.status === 'pending').length
    const notCheckedCount = Math.max(0, rosterTotal - liveRecords.length)
    const answer = /missing|not checked|absent/.test(question)
      ? `${notCheckedCount} of ${rosterTotal} students have no check-in record in ${liveCourse.code}. This count does not mark anyone absent.`
      : /review|uncertain|check/.test(question)
        ? `${reviewCount} check-ins need faculty review${pendingCount ? `, and ${pendingCount} are pending` : ''}. Review the evidence before deciding.`
        : `For ${liveCourse.code}: ${recorded} recorded, ${reviewCount} needing review, and ${notCheckedCount} with no check-in record.`
    setAssistantAnswer(answer)
    setAssistantQuestion('')
  }

  const heading = {
    overview: ['Good morning, faculty', "Here's what's happening with your classes today."],
    sessions: ['Class sessions', 'Create, open, and manage attendance for your classes.'],
    reviews: ['Review queue', 'A careful second look for uncertain attendance signals.'],
    roster: ['Student roster', `Attendance for ${liveCourse.code} · ${liveCourse.title}`],
  }[facultyView]

  return <>
    <div className="page-heading">
      <div><h1>{heading[0]}</h1><p>{heading[1]}</p></div>
      <div className="heading-actions">
        <label className="roster-course-select"><span className="sr-only">Course for uploaded roster</span><select value={importCourseId} onChange={event => setImportCourseId(event.target.value)}>{courses.map(course => <option key={course.id} value={course.id}>{course.code}</option>)}</select></label>
        <input ref={rosterFileInput} className="visually-hidden" type="file" accept=".csv,text/csv" onChange={event => void importRosterFile(event.target.files?.[0])} />
        <button className="secondary-button" onClick={() => rosterFileInput.current?.click()}><Upload size={15} /> Upload roster CSV</button>
        <button className="icon-button template-button" aria-label="Download roster template" title="Download roster template" onClick={downloadRosterTemplate}><Download size={16} /></button>
        <button className="secondary-button" onClick={exportRoster} disabled={!liveSession}><Download size={15} /> Export register</button>
        {(facultyView === 'overview' || facultyView === 'sessions') && <button className="primary-button" onClick={() => setCreateOpen(true)}><Plus size={16} /> New session</button>}
      </div>
    </div>

    {facultyView === 'overview' && <>
      <section className="stats-grid" aria-label="Attendance summary">
        <StatCard label="Attendance recorded" value={recorded} total={rosterTotal} icon={<UserCheck size={17} />} footer={<><strong>{attendanceRate}%</strong> of class checked in</>} />
        <StatCard label="Needs your review" value={reviews.length} icon={<FileCheck2 size={17} />} tone="warning" footer={reviews.length ? 'Uncertain signals, not absences' : 'Your queue is all clear'} />
        <StatCard label="Pending submissions" value={pending} icon={<TimerReset size={17} />} tone="blue" footer="Pending demo records" />
        <StatCard label="Yet to check in" value={Math.max(0, rosterTotal - liveRecords.length)} icon={<UsersRound size={17} />} tone="orange" footer={`${liveCourse.code} · Current session`} />
      </section>
      <section className="panel faculty-assistant">
        <div className="panel-header"><div className="panel-title"><h2><Sparkles size={16} /> Faculty assistant</h2><p>Quick answers from this device’s attendance data</p></div><span className="assistant-local-label">Local helper</span></div>
        <form className="assistant-form" onSubmit={answerAssistant}><input aria-label="Ask about attendance" value={assistantQuestion} onChange={event => setAssistantQuestion(event.target.value)} placeholder="Try: Who has not checked in? or What needs review?" /><button className="primary-button" type="submit"><Send size={14} /> Ask</button></form>
        {assistantAnswer && <p className="assistant-answer" role="status">{assistantAnswer}</p>}
        <small className="assistant-disclosure">Uses on-device roster and check-in data. It does not call an AI service or make attendance decisions.</small>
      </section>
      <div className="dashboard-grid">
        <div className="dashboard-column">
          {liveSession ? <LiveSession session={liveSession} recorded={recorded} total={liveCourse.studentCount} onEnd={() => updateSessionStatus(liveSession.id, 'ended')} onRoster={() => setFacultyView('roster')} /> : <div className="panel empty-state"><CalendarDays size={30} /><h3>No attendance session is open</h3><p>Start a session when your class is ready. Students will then see the check-in option.</p><button className="primary-button" onClick={() => setCreateOpen(true)}><Plus size={15} /> Start attendance</button></div>}
          <section className="panel">
            <div className="panel-header"><div className="panel-title"><h2>Recent check-ins</h2><p>Latest activity from your live class</p></div><button className="panel-link" onClick={() => setFacultyView('roster')}>View full roster <ArrowRight size={13} /></button></div>
            <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Student</th><th>Check-in</th><th>Location</th><th>Status</th><th></th></tr></thead><tbody>
              {liveRecords.slice(0, 6).map(record => <tr key={record.id}><td><StudentIdentity record={record} /></td><td>{record.timestamp}</td><td>{record.status === 'pending' ? 'Waiting…' : `${record.distance} m away`}</td><td><StatusBadge status={record.status} /></td><td>{record.status === 'review' ? <button className="table-action" onClick={() => openReview(record)}>Review</button> : <button className="icon-button" aria-label={`View ${record.studentName}`} onClick={() => openReview(record)}><MoreHorizontal size={16} /></button>}</td></tr>)}
            </tbody></table></div>
          </section>
        </div>
        <div className="dashboard-column sidebar-column">
          <section className="panel">
            <div className="panel-header"><div className="panel-title"><h2>Up next</h2><p>Your class schedule</p></div><button className="icon-button" aria-label="View sessions" onClick={() => setFacultyView('sessions')}><CalendarDays size={17} /></button></div>
            <div className="panel-body session-list">
              {sessions.filter(session => session.id !== liveSession?.id).slice(0, 3).map(session => {
                const course = courses.find(item => item.id === session.courseId) ?? courses[0]
                return <div className="session-list-item" key={session.id}><div className="session-time"><strong>{session.startTime.split(' ')[0]}</strong><small>{session.startTime.split(' ')[1] ?? ''}</small></div><div className="session-list-content"><strong>{course.code} · {course.title}</strong><small><MapPin size={11} />{course.room}</small></div><span className={`session-dot ${session.status}`} /></div>
              })}
              <button className="secondary-button full-width" onClick={() => setFacultyView('sessions')}>View all sessions <ChevronRight size={14} /></button>
            </div>
          </section>
          <section className="panel review-shortcut-panel">
            <div className="panel-header"><div className="panel-title"><h2>Needs a second look</h2><p>{reviews.length} attendance {reviews.length === 1 ? 'request' : 'requests'}</p></div><span className="review-count-badge">{reviews.length}</span></div>
            <div className="panel-body review-shortcuts">
              {reviews.slice(0, 2).map(record => <button className="review-shortcut" key={record.id} onClick={() => openReview(record)}><StudentIdentity record={record} /><span className="review-shortcut-reason">{record.reason}</span><ChevronRight size={15} /></button>)}
              {reviews.length === 0 && <div className="mini-empty"><CheckCircle2 size={22} /><span>You're all caught up.</span></div>}
              {reviews.length > 0 && <button className="panel-link full-width" onClick={() => setFacultyView('reviews')}>Open review queue <ArrowRight size={13} /></button>}
            </div>
          </section>
          <div className="info-callout"><ShieldCheck size={18} /><span><strong>No silent absences.</strong> Weak GPS and uncertain selfies always have a review path.</span></div>
        </div>
      </div>
    </>}

    {facultyView === 'sessions' && <section className="panel">
      <div className="panel-header sessions-toolbar"><div className="filter-tabs">{['all', 'live', 'scheduled', 'ended'].map(filter => <button className={`filter-tab ${sessionFilter === filter ? 'active' : ''}`} key={filter} onClick={() => setSessionFilter(filter)}>{filter === 'all' ? 'All sessions' : filter[0].toUpperCase() + filter.slice(1)}</button>)}</div><span className="table-count">{filteredSessions.length} sessions</span></div>
      <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Course</th><th>Schedule</th><th>Location</th><th>Radius</th><th>Attendance</th><th>Status</th><th></th></tr></thead><tbody>
        {filteredSessions.map(session => {
          const course = courses.find(item => item.id === session.courseId) ?? courses[0]
          const count = records.filter(record => record.sessionId === session.id && record.status === 'recorded').length
          return <tr key={session.id}><td><div className="course-table-cell"><span className="course-mini-icon">{course.code.replace(' ', '')}</span><div><strong>{course.code}</strong><small>{course.title}</small></div></div></td><td><strong>{session.startTime} – {session.endTime}</strong><small className="table-subtext">Today · {session.graceMinutes} min grace</small></td><td><span className="location-cell"><MapPin size={13} />{session.location}</span></td><td>{session.radius} m</td><td><strong>{count}</strong> / {course.studentCount}</td><td><StatusBadge status={session.status} /></td><td>{session.status === 'live' ? <button className="table-action danger-text" onClick={() => updateSessionStatus(session.id, 'ended')}>End session</button> : session.status === 'scheduled' ? <button className="table-action" onClick={() => updateSessionStatus(session.id, 'live')}>Start now</button> : <button className="table-action" onClick={() => notify('The ended session register is ready to export.', 'info')}>View register</button>}</td></tr>
        })}
      </tbody></table></div>
      {filteredSessions.length === 0 && <div className="empty-state"><CalendarDays size={28} /><h3>No sessions here</h3><p>Try another filter or create a new attendance session.</p></div>}
    </section>}

    {facultyView === 'reviews' && <>
      <div className="review-page-top"><div className="info-callout"><Info size={18} /><span>Review uncertain signals rather than treating them as proof. Your decision and note are saved in the prototype history.</span></div><div className="filter-tabs">{[['all', 'All requests'], ['gps', 'GPS'], ['selfie', 'Selfie'], ['appeals', 'Appeals']].map(([id, label]) => <button key={id} className={`filter-tab ${reviewFilter === id ? 'active' : ''}`} onClick={() => setReviewFilter(id)}>{label}</button>)}</div></div>
      {filteredReviews.length ? <div className="review-grid">{filteredReviews.map(record => <article className="review-card" key={record.id}>
        <div className="review-card-header"><StudentIdentity record={record} /><StatusBadge status={record.status} /></div>
        <div className="review-reason"><AlertCircle size={17} /><div><strong>{record.reason}</strong><span>Submitted at {record.timestamp}</span></div></div>
        <div className="evidence-grid"><div><LocateFixed size={15} /><span>Distance<strong>{record.distance} m</strong></span></div><div><MapPin size={15} /><span>GPS accuracy<strong>±{record.accuracy} m</strong></span></div><div><ShieldCheck size={15} /><span>Verification<strong>{record.verification === 'automatic' ? 'Signals checked' : 'Manual'}</strong></span></div></div>
        {record.appeal && <div className="appeal-note"><strong>Student note</strong><p>“{record.appeal}”</p></div>}
        <div className="review-card-actions"><button className="secondary-button" onClick={() => openReview(record, 'retry')}><TimerReset size={14} /> Request retry</button><button className="primary-button" onClick={() => openReview(record)}><Check size={15} /> Confirm attendance</button></div>
      </article>)}</div> : <section className="panel empty-state"><CheckCircle2 size={34} /><h3>Your review queue is clear</h3><p>There are no requests in this view. Confirmed decisions remain in the attendance register.</p><button className="secondary-button" onClick={() => setReviewFilter('all')}>Show all requests</button></section>}
    </>}

    {facultyView === 'roster' && <section className="panel">
      <div className="panel-header roster-toolbar"><div className="search-box"><Search size={15} /><input className="search-input" aria-label="Search students" placeholder="Search name or roll number..." value={search} onChange={event => setSearch(event.target.value)} /></div><div className="filter-tabs"><Filter size={14} />{[['all', 'All'], ['recorded', 'Recorded'], ['review', 'Review'], ['not-checked', 'Not checked in']].map(([id, label]) => <button key={id} className={`filter-tab ${rosterFilter === id ? 'active' : ''}`} onClick={() => setRosterFilter(id)}>{label}</button>)}</div></div>
      <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Student</th><th>Check-in time</th><th>Distance</th><th>Accuracy</th><th>Decision</th><th>Status</th><th></th></tr></thead><tbody>
        {filteredRoster.map(record => <tr key={record.id}><td><StudentIdentity record={record} /></td><td>{record.timestamp}</td><td>{record.status === 'not-checked' || record.status === 'pending' ? '—' : `${record.distance} m`}</td><td>{record.status === 'not-checked' || record.status === 'pending' ? '—' : `±${record.accuracy} m`}</td><td className="capitalize">{record.verification}</td><td><StatusBadge status={record.status} /></td><td>{record.status !== 'not-checked' && record.status !== 'pending' && <button className="table-action" onClick={() => openReview(record)}>{record.status === 'review' ? 'Review' : 'Adjust'}</button>}</td></tr>)}
      </tbody></table></div>
      <div className="table-footer"><span>Showing {filteredRoster.length} of {roster.length} students</span><span>{recorded} recorded · {reviews.length} in review</span></div>
      {filteredRoster.length === 0 && <div className="empty-state"><Search size={28} /><h3>No students found</h3><p>Try a different name, roll number, or status filter.</p></div>}
    </section>}

    {createOpen && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setCreateOpen(false) }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-session-title">
      <form onSubmit={event => { event.preventDefault(); createSession(newSession); setCreateOpen(false) }}>
        <div className="modal-header"><div><h2 id="new-session-title">Start an attendance session</h2><p>Choose a class and its approved meeting place.</p></div><button type="button" className="icon-button" aria-label="Close" onClick={() => setCreateOpen(false)}><X size={19} /></button></div>
        <div className="modal-body">
          <div className="form-field"><label htmlFor="session-course">Course</label><select id="session-course" value={newSession.courseId} onChange={event => { const course = courses.find(item => item.id === event.target.value) ?? courses[0]; const pin = initialSessions.find(session => session.courseId === course.id); setNewSession({ ...newSession, courseId: course.id, location: course.room, latitude: pin?.latitude ?? newSession.latitude, longitude: pin?.longitude ?? newSession.longitude }) }}>{courses.map(course => <option key={course.id} value={course.id}>{course.code} · {course.title}</option>)}</select></div>
          <div className="form-field"><label htmlFor="session-location">Approved class location</label><div className="input-with-icon"><MapPin size={15} /><input id="session-location" required value={newSession.location} onChange={event => setNewSession({ ...newSession, location: event.target.value })} /></div><div className="form-grid geo-grid"><div className="form-field"><label htmlFor="session-latitude">Latitude</label><input id="session-latitude" type="number" step="any" required value={newSession.latitude} onChange={event => setNewSession({ ...newSession, latitude: Number(event.target.value) })} /></div><div className="form-field"><label htmlFor="session-longitude">Longitude</label><input id="session-longitude" type="number" step="any" required value={newSession.longitude} onChange={event => setNewSession({ ...newSession, longitude: Number(event.target.value) })} /></div></div><button type="button" className="secondary-button location-button" onClick={useDeviceLocation}><LocateFixed size={14} /> Use this device location</button><small>Set the approved classroom pin. GPS geofencing is a check-in signal and may need faculty review indoors.</small></div>
          <div className="form-grid"><div className="form-field"><label htmlFor="session-radius">Location radius</label><div className="input-suffix"><input id="session-radius" type="number" min="20" max="500" required value={newSession.radius} onChange={event => setNewSession({ ...newSession, radius: Number(event.target.value) })} /><span>meters</span></div></div><div className="form-field"><label htmlFor="session-duration">Check-in window</label><div className="input-suffix"><input id="session-duration" type="number" min="5" max="180" required value={newSession.durationMinutes} onChange={event => setNewSession({ ...newSession, durationMinutes: Number(event.target.value) })} /><span>minutes</span></div></div></div>
          <div className="form-field"><label htmlFor="session-grace">Grace period</label><select id="session-grace" value={newSession.graceMinutes} onChange={event => setNewSession({ ...newSession, graceMinutes: Number(event.target.value) })}><option value="0">No grace period</option><option value="5">5 minutes</option><option value="10">10 minutes</option><option value="15">15 minutes</option></select></div>
          <div className="info-callout"><Info size={17} /><span>Start with a generous radius and calibrate it on site. Indoor GPS can drift; uncertain readings go to review.</span></div>
        </div>
        <div className="modal-footer"><button type="button" className="secondary-button" onClick={() => setCreateOpen(false)}>Cancel</button><button className="primary-button" type="submit"><span className="button-live-dot" /> Start attendance</button></div>
      </form>
    </div></div>}

    {selectedRecord && <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="review-title"><form onSubmit={submitReview}>
      <div className="modal-header"><div><h2 id="review-title">Review attendance</h2><p>Make a fair decision with a clear audit note.</p></div><button type="button" className="icon-button" aria-label="Close" onClick={() => setSelectedRecord(null)}><X size={19} /></button></div>
      <div className="modal-body">
        <div className="review-student-summary"><StudentIdentity record={selectedRecord} /><StatusBadge status={selectedRecord.status} /></div>
        <div className="evidence-grid modal-evidence"><div><LocateFixed size={15} /><span>Distance<strong>{selectedRecord.distance} m</strong></span></div><div><MapPin size={15} /><span>GPS accuracy<strong>±{selectedRecord.accuracy} m</strong></span></div><div><Clock3 size={15} /><span>Submitted<strong>{selectedRecord.timestamp}</strong></span></div></div>
        {selectedRecord.selfie ? <img className="review-selfie" src={selectedRecord.selfie} alt={`Check-in capture for ${selectedRecord.studentName}`} /> : <div className="selfie-placeholder"><ShieldCheck size={24} /><div><strong>Demo evidence record</strong><span>No selfie is attached to this seeded test record.</span></div></div>}
        {selectedRecord.appeal && <div className="appeal-note"><strong>Student correction request</strong><p>“{selectedRecord.appeal}”</p></div>}
        <div className="form-field decision-field"><span className="field-label">Decision</span><div className="decision-options"><button type="button" className={reviewOutcome === 'recorded' ? 'selected' : ''} onClick={() => setReviewOutcome('recorded')}><CheckCircle2 size={17} /><span><strong>Confirm attendance</strong><small>Record student as present</small></span></button><button type="button" className={reviewOutcome === 'retry' ? 'selected' : ''} onClick={() => setReviewOutcome('retry')}><TimerReset size={17} /><span><strong>Request another try</strong><small>Do not mark as absent</small></span></button></div></div>
        <div className="form-field"><label htmlFor="review-note">Reason for your decision <span className="required">*</span></label><textarea id="review-note" required minLength={4} placeholder="e.g. Confirmed with the student in class; indoor GPS drift is common in this room." value={reviewNote} onChange={event => setReviewNote(event.target.value)} /><small>This note is required and stays with the attendance history.</small></div>
      </div>
      <div className="modal-footer"><button type="button" className="secondary-button" onClick={() => setSelectedRecord(null)}>Cancel</button><button className="primary-button" type="submit" disabled={!reviewNote.trim()}><Send size={14} /> Save decision</button></div>
    </form></div></div>}
  </>
}

function StatCard({ label, value, total, icon, footer, tone = '' }: { label: string; value: number; total?: number; icon: React.ReactNode; footer: React.ReactNode; tone?: string }) {
  return <article className="stat-card"><div className="stat-card-top"><span className="stat-label">{label}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><div className="stat-value">{value}{total !== undefined && <small> / {total}</small>}</div><div className="stat-footer">{footer}</div></article>
}

function LiveSession({ session, recorded, total, onEnd, onRoster }: { session: ClassSession; recorded: number; total: number; onEnd: () => void; onRoster: () => void }) {
  const { courses } = useApp()
  const course = courses.find(item => item.id === session.courseId) ?? courses[0]
  return <section className="live-session-card">
    <div className="live-session-top"><div className="live-session-course"><span className="course-code-icon">{course.code.replace(' ', '')}</span><div><h3>{course.code} · {course.title}</h3><p>Attendance is open for this class</p></div></div><span className="live-pill"><span /> LIVE SESSION</span></div>
    <div className="live-session-details"><span><Clock3 size={14} /> {session.startTime} – {session.endTime}</span><span><MapPin size={14} /> {session.location}</span><span><LocateFixed size={14} /> {session.radius} m radius</span></div>
    <div className="live-session-bottom"><div className="session-progress"><div className="session-progress-label"><span>Class attendance</span><strong>{recorded} of {total} students</strong></div><div className="progress-track" role="progressbar" aria-label="Class attendance" aria-valuenow={recorded} aria-valuemin={0} aria-valuemax={total}><div className="progress-fill" style={{ width: `${Math.min(100, recorded / total * 100)}%` }} /></div></div><div className="button-row"><button className="live-end-button" onClick={onEnd}>End session</button><button className="primary-button" onClick={onRoster}>View roster <ArrowRight size={14} /></button></div></div>
  </section>
}





import { useEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, CalendarDays, Camera, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, GraduationCap, Info, LoaderCircle, LocateFixed, LockKeyhole, MapPin, Navigation, RefreshCw, Send, ShieldCheck, Sparkles, UserRound, Wifi, X } from 'lucide-react'
import { useApp } from '../store'
import { ConnectionStatus } from './ConnectionStatus'
import type { AttendanceRecord, CheckInResult } from '../types'

type CheckInStep = 'intro' | 'location' | 'camera' | 'processing' | 'result'
interface LocationEvidence { latitude: number; longitude: number; accuracy: number; capturedAt: number }

const demoSelfie = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#dbe8d3"/><stop offset="1" stop-color="#9ebaac"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><circle cx="320" cy="190" r="78" fill="#f1dfca"/><path d="M160 480c10-125 70-190 160-190s150 65 160 190" fill="#244c40"/><circle cx="320" cy="190" r="79" fill="none" stroke="#fff" stroke-width="4"/><text x="320" y="438" text-anchor="middle" font-family="Arial" font-size="18" fill="#fff">DEMO CAPTURE · NOT BIOMETRIC EVIDENCE</text></svg>')}`

function StudentBrand() {
  return <div className="student-brand"><span className="student-brand-mark"><MapPin size={22} fill="currentColor" /><Check size={13} /></span><span>geotag<b>.</b></span></div>
}

export function StudentPortal({ onSwitchRole }: { onSwitchRole: () => void }) {
  const { courses, sessions, records, currentStudent, submitAttendance, requestCorrection, notify } = useApp()
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [step, setStep] = useState<CheckInStep>('intro')
  const [location, setLocation] = useState<LocationEvidence | null>(null)
  const [selfie, setSelfie] = useState<string>()
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [cameraLoading, setCameraLoading] = useState(false)
  const [demoMode, setDemoMode] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [correctionTarget, setCorrectionTarget] = useState<string | null>(null)
  const [correctionText, setCorrectionText] = useState('')
  const [historyFilter, setHistoryFilter] = useState<'all' | 'recorded' | 'review'>('all')
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const activeSession = sessions.find(session => session.status === 'live')
  const activeCourse = courses.find(course => course.id === activeSession?.courseId)
  const currentRecord = records.find(record => record.sessionId === activeSession?.id && record.studentId === currentStudent.id)
  const upcoming = sessions.filter(session => session.status === 'scheduled')
  const studentRecords = records.filter(record => record.studentId === currentStudent.id)

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }

  useEffect(() => {
    if (step !== 'camera' || selfie || !checkInOpen) { stopCamera(); return }
    let cancelled = false
    setCameraLoading(true)
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraLoading(false)
      setError('This device does not support in-app camera capture. Try another browser or choose assisted review.')
      return
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(async stream => {
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return }
        streamRef.current = stream
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
      })
      .catch(() => { if (!cancelled) setError('We couldn’t open your camera. Allow camera access in your device or browser settings, or choose assisted review.') })
      .finally(() => { if (!cancelled) setCameraLoading(false) })
    return () => { cancelled = true; stopCamera() }
  }, [step, selfie, checkInOpen])

  useEffect(() => () => stopCamera(), [])

  const resetFlow = () => {
    stopCamera()
    setStep('intro'); setLocation(null); setSelfie(undefined); setResult(null); setError(''); setDemoMode(false); setLocating(false)
  }
  const closeFlow = () => { setCheckInOpen(false); resetFlow() }
  const openFlow = () => { resetFlow(); setCheckInOpen(true) }

  const useLocation = (coords: GeolocationCoordinates) => {
    setLocation({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy, capturedAt: Date.now() })
    setLocating(false); setError(''); setStep('camera')
  }

  const requestLocation = () => {
    setLocating(true); setError('')
    if (!navigator.geolocation) { setLocating(false); setError('This browser does not support location. You can use the demo controls or ask for assisted check-in.'); return }
    navigator.geolocation.getCurrentPosition(
      position => useLocation(position.coords),
      geoError => {
        setLocating(false)
        setError(geoError.code === geoError.PERMISSION_DENIED ? 'Location access is off. Allow it in your device or browser settings, then try again. You can also request help from your faculty.' : 'We couldn’t get a precise location. Move near a window or an open area and try again.')
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 },
    )
  }

  const useDemoLocation = () => {
    if (!activeSession) return
    setDemoMode(true)
    setLocation({ latitude: activeSession.latitude + 0.00008, longitude: activeSession.longitude + 0.00006, accuracy: 12, capturedAt: Date.now() })
    setError(''); setLocating(false); setStep('camera')
  }

  const captureSelfie = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) { setError('The camera is still getting ready. Wait a moment and try again.'); return }
    canvas.width = video.videoWidth || 640; canvas.height = video.videoHeight || 480
    const context = canvas.getContext('2d')
    if (!context) return
    context.translate(canvas.width, 0); context.scale(-1, 1); context.drawImage(video, 0, 0, canvas.width, canvas.height)
    setSelfie(canvas.toDataURL('image/jpeg', .78)); setError(''); stopCamera()
  }

  const submit = () => {
    if (!activeSession || !location || !selfie) return
    setStep('processing'); setError('')
    window.setTimeout(() => {
      const checkInResult = submitAttendance({ sessionId: activeSession.id, ...location, selfie })
      setResult(checkInResult); setStep('result')
    }, 1300)
  }

  const assistedReview = () => {
    if (!activeSession || !location) return
    const checkInResult = submitAttendance({ sessionId: activeSession.id, ...location, selfie: undefined })
    setResult(checkInResult); setStep('result'); setError('')
  }

  const openCorrection = (recordId: string) => { setCorrectionText(''); setCorrectionTarget(recordId) }
  const submitCorrection = () => {
    if (!correctionTarget || !correctionText.trim()) return
    requestCorrection(correctionTarget, correctionText.trim())
    setCorrectionTarget(null)
    if (result?.record) setResult({ ...result, title: 'Correction request sent', message: 'Your faculty can now review your note alongside the original check-in. You have not been marked absent.' })
  }

  const historyItems = [
    ...studentRecords.map(record => ({ id: record.id, course: courses.find(course => course.id === sessions.find(session => session.id === record.sessionId)?.courseId), date: 'Today', time: record.timestamp, status: record.status, record })),
    { id: 'history-1', course: courses[0], date: 'Wednesday', time: '9:04 AM', status: 'recorded' as const, record: undefined },
    { id: 'history-2', course: courses[1], date: 'Tuesday', time: '11:07 AM', status: 'recorded' as const, record: undefined },
    { id: 'history-3', course: courses[2], date: 'Monday', time: '2:03 PM', status: 'recorded' as const, record: undefined },
    { id: 'history-4', course: courses[0], date: 'Last Friday', time: '9:02 AM', status: 'recorded' as const, record: undefined },
  ].filter(item => historyFilter === 'all' || item.status === historyFilter)

  return <div className="student-portal">
    <header className="student-header"><div className="student-header-inner"><StudentBrand /><nav className="student-nav" aria-label="Student navigation"><button className="active">Today</button><button onClick={() => document.getElementById('attendance-history')?.scrollIntoView({ behavior: 'smooth' })}>Attendance</button><button onClick={() => notify('Need help? Contact your class faculty or student support.', 'info')}>Support</button></nav><div className="student-header-right"><ConnectionStatus /><span className="private-indicator"><ShieldCheck size={14} /> Private by design</span><div className="student-profile-wrap"><button className="student-profile" onClick={() => setProfileOpen(!profileOpen)}><span className="student-avatar">AM</span><span><strong>{currentStudent.name}</strong><small>{currentStudent.rollNumber}</small></span><ChevronDown size={15} /></button>{profileOpen && <div className="profile-menu student-profile-menu"><button onClick={onSwitchRole}><GraduationCap size={16} /> Switch to faculty demo</button><button onClick={() => notify('Student support is available through your institution.', 'info')}><CircleHelp size={16} /> Get help</button></div>}</div></div></div></header>

    <main className="student-main">
      <div className="student-welcome"><div><p className="student-eyebrow">MY DAY</p><h1>Good morning, Alex <span>👋</span></h1><p>You have 3 classes today. Your next one is ready for check-in.</p></div><div className="today-chip"><CalendarDays size={16} /><span>{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date())}</span></div></div>
      <div className="student-dashboard-grid">
        <div className="student-primary-column">
          <section className={`active-class-card ${currentRecord?.status === 'recorded' ? 'checked-in' : ''}`}>
            <div className="class-card-accent" />
            <div className="active-class-content">
              <div className="active-class-top"><span className="happening-badge"><span /> {currentRecord?.status === 'recorded' ? 'ATTENDANCE RECORDED' : 'HAPPENING NOW'}</span><span className="class-time"><Clock3 size={14} /> {activeSession ? `${activeSession.startTime} – ${activeSession.endTime}` : 'No live session'}</span></div>
              {activeSession && activeCourse ? <>
                <div className="active-course"><span className="active-course-icon"><BookOpen size={24} /></span><div><span className="course-code">{activeCourse.code}</span><h2>{activeCourse.title}</h2><p>{activeCourse.instructor}</p></div></div>
                <div className="class-location"><MapPin size={16} /><span>{activeSession.location}</span><span className="location-separator">·</span><span>{activeSession.radius} m check-in area</span></div>
                {currentRecord?.status === 'recorded' ? <div className="student-success-banner"><span className="success-check"><Check size={23} /></span><div><strong>You’re checked in</strong><p>Recorded at {currentRecord.timestamp}. Enjoy your class!</p></div><CheckCircle2 size={22} /></div> : currentRecord?.status === 'review' ? <div className="student-review-banner"><AlertCircle size={23} /><div><strong>Your check-in is being reviewed</strong><p>No absence has been recorded. Your faculty will take a look.</p></div><button onClick={() => openCorrection(currentRecord.id)}>Add a note</button></div> : <>
                  <button className="mark-attendance-button" onClick={openFlow}><LocateFixed size={19} />{currentRecord?.status === 'retry' ? 'Try attendance again' : 'Mark my attendance'}<ArrowRight size={18} /></button>
                  <div className="checkin-assurance"><span><Clock3 size={12} /> Takes less than a minute</span><span><LockKeyhole size={12} /> One-time location & camera</span></div>
                </>}
              </> : <div className="no-active-class"><CheckCircle2 size={34} /><h2>No class is open right now</h2><p>Your next scheduled class appears below. Check back when your faculty opens attendance.</p></div>}
            </div>
          </section>
          <div className="student-trust-note"><ShieldCheck size={17} /><p><strong>Your location is never tracked in the background.</strong> GeoTag requests it once, only when you choose to check in.</p></div>
        </div>
        <aside className="student-side-column">
          <section className="student-panel attendance-summary"><div className="student-panel-heading"><div><p className="student-eyebrow">THIS SEMESTER</p><h2>Your attendance</h2></div><span className="summary-icon"><Sparkles size={18} /></span></div><div className="attendance-score"><strong>92<span>%</span></strong><span className="good-standing"><CheckCircle2 size={12} /> Good standing</span></div><div className="progress-track"><div className="progress-fill" style={{ width: '92%' }} /></div><div className="attendance-summary-footer"><span>22 classes attended</span><span>24 total</span></div><div className="summary-encouragement"><span>🌱</span><p>Great consistency! Keep showing up.</p></div></section>
          <section className="student-panel next-up-panel"><div className="student-panel-heading"><h2>Coming up</h2><CalendarDays size={17} /></div>{upcoming.length ? upcoming.map(session => { const course = courses.find(item => item.id === session.courseId); return <div className="upcoming-class" key={session.id}><div className="upcoming-time"><strong>{session.startTime.split(' ')[0]}</strong><span>{session.startTime.split(' ')[1]}</span></div><div><strong>{course?.code} · {course?.title}</strong><span><MapPin size={11} />{session.location}</span></div></div> }) : <p className="muted-copy">No more scheduled classes today.</p>}<div className="upcoming-class muted"><div className="upcoming-time"><strong>4:00</strong><span>PM</span></div><div><strong>CS 305 · Database Systems</strong><span><MapPin size={11} />Technology Center · 112</span></div></div></section>
        </aside>
      </div>

      <section className="student-panel history-panel" id="attendance-history"><div className="student-panel-heading history-heading"><div><h2>Recent attendance</h2><p>Your latest check-ins across all classes</p></div><div className="filter-tabs">{[['all', 'All'], ['recorded', 'Recorded'], ['review', 'In review']].map(([id, label]) => <button key={id} className={`filter-tab ${historyFilter === id ? 'active' : ''}`} onClick={() => setHistoryFilter(id as typeof historyFilter)}>{label}</button>)}</div></div><div className="student-history-list">{historyItems.map(item => <div className="history-row" key={item.id}><span className="history-course-icon">{item.course?.code.replace('CS ', '')}</span><div className="history-course"><strong>{item.course?.title}</strong><span>{item.course?.code} · {item.course?.instructor}</span></div><div className="history-date"><strong>{item.date}</strong><span>{item.time}</span></div><span className={`status-badge ${item.status}`}>{item.status === 'recorded' ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}{item.status === 'recorded' ? 'Recorded' : item.status === 'review' ? 'In review' : item.status === 'retry' ? 'Try again' : 'Pending'}</span><div className="history-action">{item.record && item.record.status !== 'recorded' && <button className="table-action" onClick={() => openCorrection(item.record!.id)}>{item.record.appeal ? 'Note sent' : 'Request correction'}</button>}</div></div>)}{historyItems.length === 0 && <div className="empty-state"><CheckCircle2 size={26} /><h3>Nothing in this view</h3><p>Your attendance updates will appear here.</p></div>}</div></section>
      <footer className="student-footer"><span><StudentBrand /> · Campus attendance, made human.</span><button onClick={() => notify('GeoTag uses one-time foreground evidence only. Raw evidence requires production retention controls.', 'info')}><ShieldCheck size={13} /> Privacy & data use</button></footer>
    </main>

    {checkInOpen && <div className="checkin-overlay" role="dialog" aria-modal="true" aria-labelledby="checkin-title"><div className="checkin-modal">
      <div className="checkin-header"><div className="checkin-course"><span>{activeCourse?.code.replace(' ', '')}</span><div><strong id="checkin-title">{step === 'result' ? 'Attendance update' : 'Mark attendance'}</strong><small>{activeCourse?.code} · {activeCourse?.title}</small></div></div>{step !== 'processing' && <button className="icon-button" aria-label="Close check-in" onClick={closeFlow}><X size={20} /></button>}</div>
      {step !== 'result' && <div className="checkin-steps" aria-label="Check-in progress">{[['intro', 'Review'], ['location', 'Location'], ['camera', 'Selfie'], ['processing', 'Submit']].map(([id, label], index) => { const order = ['intro', 'location', 'camera', 'processing']; const current = order.indexOf(step); return <div className={`checkin-step ${index < current ? 'complete' : ''} ${index === current ? 'current' : ''}`} key={id}><span>{index < current ? <Check size={12} /> : index + 1}</span><small>{label}</small></div> })}</div>}
      <div className="checkin-body">
        {demoMode && step !== 'result' && <div className="demo-evidence-banner"><Sparkles size={14} /><span>Demo evidence is on. No real verification is being performed.</span></div>}
        {step === 'intro' && <div className="checkin-intro"><span className="intro-illustration"><LocateFixed size={35} /><span><Camera size={19} /></span></span><h2>Let’s get you checked in</h2><p>We’ll ask for two things, just this once. It usually takes less than a minute.</p><div className="permission-list"><div><span><Navigation size={20} /></span><div><strong>Your current location</strong><p>One fresh reading to check you’re near your classroom. No background tracking.</p></div></div><div><span><Camera size={20} /></span><div><strong>A quick selfie</strong><p>A live in-app capture for your faculty’s attendance record. No gallery uploads.</p></div></div></div><div className="checkin-privacy"><LockKeyhole size={14} /><span>Only your authorized class faculty can review check-in evidence.</span></div><button className="primary-button full-width large-button" onClick={() => { setStep('location'); requestLocation() }}>Continue to location <ArrowRight size={17} /></button><p className="checkin-terms">By continuing, you choose to share this evidence for this attendance action.</p></div>}
        {step === 'location' && <div className="evidence-step"><span className={`evidence-illustration location-illustration ${locating ? 'locating' : ''}`}><Navigation size={34} /><i /><i /><i /></span><h2>{locating ? 'Finding your location…' : 'Let’s check your location'}</h2><p>{locating ? 'Keep this screen open. We’re requesting one fresh reading from your device.' : 'We need one current location reading. Stay near your classroom for the best result.'}</p>{locating && <div className="location-loading"><LoaderCircle className="spin" size={18} /><span>This can take a few seconds</span></div>}{error && <div className="checkin-error"><AlertCircle size={17} /><span>{error}</span></div>}<div className="location-facts"><span><CheckCircle2 size={14} /> Requested only once</span><span><CheckCircle2 size={14} /> Never in the background</span></div>{!locating && <button className="primary-button full-width large-button" onClick={requestLocation}><RefreshCw size={16} /> Try location again</button>}{!locating && <button className="text-button" onClick={() => setStep('intro')}><ArrowLeft size={14} /> Back</button>}<DemoControls onDemo={useDemoLocation} label="Use demo location" /></div>}
        {step === 'camera' && <div className="evidence-step camera-step"><div className="camera-heading"><div><h2>{selfie ? 'Looking good!' : 'Take a quick selfie'}</h2><p>{selfie ? 'Check the capture, then continue when you’re ready.' : 'Center your face in the frame and find a well-lit spot.'}</p></div>{selfie && <span className="status-badge recorded"><Check size={12} /> Captured</span>}</div><div className={`camera-frame ${selfie ? 'has-capture' : ''}`}>{selfie ? <img src={selfie} alt="Your check-in capture" /> : <><video ref={videoRef} autoPlay playsInline muted aria-label="Live front camera preview" />{cameraLoading && <div className="camera-loading"><LoaderCircle className="spin" size={28} /><span>Starting your camera…</span></div>}{!cameraLoading && !error && <div className="face-guide" />}{error && <div className="camera-unavailable"><Camera size={30} /><strong>Camera unavailable</strong><span>You can retry or choose assisted review.</span></div>}</>}<span className="camera-label"><LockKeyhole size={11} /> {demoMode ? 'Demo capture only' : 'Live camera · no gallery'}</span></div><canvas ref={canvasRef} hidden />{error && <div className="checkin-error"><AlertCircle size={17} /><span>{error}</span></div>}{!selfie ? <><button className="primary-button full-width large-button" disabled={cameraLoading || Boolean(error)} onClick={captureSelfie}><Camera size={18} /> Capture selfie</button>{error && <div className="button-row centered"><button className="secondary-button" onClick={() => { setSelfie(undefined); setError(''); setStep('intro'); window.setTimeout(() => setStep('camera'), 0) }}><RefreshCw size={14} /> Retry camera</button><button className="text-button" onClick={assistedReview}>Request assisted review</button></div>}<DemoControls onDemo={() => { setDemoMode(true); setSelfie(demoSelfie); setError(''); stopCamera() }} label="Use demo capture" /></> : <div className="capture-actions"><button className="secondary-button" onClick={() => { setSelfie(undefined); setError('') }}><RefreshCw size={15} /> Retake</button><button className="primary-button" onClick={submit}>Submit check-in <ArrowRight size={16} /></button></div>}<p className="checkin-terms">A selfie is evidence for review, not perfect proof of identity.</p></div>}
        {step === 'processing' && <div className="evidence-step processing-step"><span className="processing-illustration"><ShieldCheck size={39} /><LoaderCircle className="spin" size={82} /></span><h2>Checking your attendance</h2><p>We’re reviewing your session, location freshness, and capture. Keep this screen open for a moment.</p><div className="processing-list"><span><CheckCircle2 size={15} /> Session and enrollment</span><span><CheckCircle2 size={15} /> One-time location reading</span><span><LoaderCircle className="spin" size={15} /> Attendance decision</span></div><small>Prototype checks run locally. Production decisions belong on the server.</small></div>}
        {step === 'result' && result && <div className={`evidence-step result-step result-${result.status}`}><span className="result-icon">{result.status === 'recorded' ? <Check size={40} /> : result.status === 'review' ? <AlertCircle size={38} /> : <RefreshCw size={35} />}</span><span className={`result-kicker ${result.status}`}>{result.status === 'recorded' ? 'ATTENDANCE RECORDED' : result.status === 'review' ? 'SUBMITTED FOR REVIEW' : 'NOT SUBMITTED YET'}</span><h2>{result.title}</h2><p>{result.message}</p><div className="result-details"><div><span>Class</span><strong>{activeCourse?.code} · {activeCourse?.title}</strong></div><div><span>Time</span><strong>{result.record?.timestamp ?? 'Not recorded'}</strong></div>{result.record && <div><span>Location distance</span><strong>{result.record.distance} m from class</strong></div>}</div>{result.status === 'review' && <div className="info-callout"><Info size={16} /><span>You can add context for your faculty. A correction request never automatically becomes an absence.</span></div>}<div className="result-actions">{result.status === 'retry' && <button className="primary-button full-width large-button" onClick={resetFlow}><RefreshCw size={17} /> Try again</button>}{result.status === 'review' && result.record && !result.record.appeal && <button className="secondary-button full-width" onClick={() => openCorrection(result.record!.id)}><Send size={15} /> Add a correction request</button>}<button className={result.status === 'recorded' ? 'primary-button full-width large-button' : 'text-button'} onClick={closeFlow}>{result.status === 'recorded' ? 'Done' : 'Back to my classes'} {result.status === 'recorded' && <Check size={17} />}</button></div></div>}
      </div>
      <div className="checkin-footer"><ShieldCheck size={13} /><span>One-time evidence · No background tracking</span><button onClick={() => notify('For camera, location, or network trouble, use assisted review or contact faculty.', 'info')}>Need help?</button></div>
    </div></div>}

    {correctionTarget && <div className="modal-backdrop" role="presentation"><div className="modal correction-modal" role="dialog" aria-modal="true" aria-labelledby="correction-title"><form onSubmit={event => { event.preventDefault(); submitCorrection() }}><div className="modal-header"><div><h2 id="correction-title">Request a correction</h2><p>Tell your faculty what happened. Your original result stays in the history.</p></div><button type="button" className="icon-button" aria-label="Close" onClick={() => setCorrectionTarget(null)}><X size={19} /></button></div><div className="modal-body"><div className="info-callout"><ShieldCheck size={17} /><span>Weak GPS, camera trouble, and device issues deserve a human review. You don’t need technical details.</span></div><div className="form-field correction-textarea"><label htmlFor="correction-note">What would you like your faculty to know?</label><textarea id="correction-note" autoFocus required minLength={5} placeholder="e.g. I was in class, but my phone couldn’t get an accurate GPS reading indoors." value={correctionText} onChange={event => setCorrectionText(event.target.value)} /><small>Your note will be attached to this attendance record for review.</small></div></div><div className="modal-footer"><button type="button" className="secondary-button" onClick={() => setCorrectionTarget(null)}>Cancel</button><button className="primary-button" type="submit" disabled={!correctionText.trim()}><Send size={14} /> Send request</button></div></form></div></div>}
  </div>
}

function DemoControls({ onDemo, label }: { onDemo: () => void; label: string }) {
  const [open, setOpen] = useState(false)
  return <div className="demo-controls"><button className="demo-toggle" onClick={() => setOpen(!open)}><Sparkles size={12} /> Prototype controls <ChevronDown size={12} /></button>{open && <div className="demo-panel"><p>Testing without campus hardware? Use clearly marked test evidence.</p><button className="secondary-button full-width" onClick={onDemo}><Sparkles size={14} /> {label}</button></div>}</div>
}

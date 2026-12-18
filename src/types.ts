export type Role = 'faculty' | 'student'
export type FacultyView = 'overview' | 'sessions' | 'reviews' | 'roster'
export type AttendanceStatus = 'recorded' | 'review' | 'retry' | 'pending' | 'absent' | 'not-checked'
export type SessionStatus = 'live' | 'scheduled' | 'ended'

export interface Course {
  id: string
  code: string
  title: string
  instructor: string
  schedule: string
  room: string
  studentCount: number
  color: string
}

export interface StudentRosterEntry {
  id: string
  courseId: string
  name: string
  rollNumber: string
  email?: string
}

export interface ClassSession {
  id: string
  courseId: string
  location: string
  latitude: number
  longitude: number
  radius: number
  startTime: string
  endTime: string
  graceMinutes: number
  status: SessionStatus
}

export interface AttendanceRecord {
  id: string
  sessionId: string
  studentId: string
  studentName: string
  rollNumber: string
  timestamp: string
  status: AttendanceStatus
  distance: number
  accuracy: number
  verification: 'automatic' | 'manual' | 'pending'
  reason?: string
  reviewNote?: string
  selfie?: string
  appeal?: string
}

export interface NewSession {
  courseId: string
  location: string
  latitude: number
  longitude: number
  radius: number
  durationMinutes: number
  graceMinutes: number
}

export interface CheckInInput {
  sessionId: string
  latitude: number
  longitude: number
  accuracy: number
  capturedAt: number
  selfie?: string
}

export interface CheckInResult {
  status: AttendanceStatus
  title: string
  message: string
  record?: AttendanceRecord
}

export interface ToastMessage {
  id: number
  message: string
  kind: 'success' | 'info' | 'error'
}

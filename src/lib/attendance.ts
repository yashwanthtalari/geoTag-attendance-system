import type { AttendanceStatus, CheckInInput, ClassSession } from '../types'

export interface Evaluation {
  status: AttendanceStatus
  title: string
  message: string
  reason: string
  distance: number
}

export function distanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const earthRadius = 6371000
  const toRadians = (value: number) => value * Math.PI / 180
  const deltaLat = toRadians(lat2 - lat1)
  const deltaLon = toRadians(lon2 - lon1)
  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(deltaLon / 2) ** 2
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export function evaluateCheckIn(session: ClassSession, input: CheckInInput, now = Date.now()): Evaluation {
  const distance = distanceInMeters(input.latitude, input.longitude, session.latitude, session.longitude)
  const age = now - input.capturedAt
  if (session.status !== 'live') {
    return { status: 'retry', title: 'This session has closed', message: 'Attendance is not open for this class. Ask your faculty about the alternative check-in process.', reason: 'Session is not open', distance }
  }
  if (age > 120_000 || age < -30_000) {
    return { status: 'retry', title: 'Location needs refreshing', message: 'Your location reading was not fresh enough. Move near a window and try once more.', reason: 'Stale location evidence', distance }
  }
  if (!Number.isFinite(distance) || input.accuracy <= 0 || !Number.isFinite(input.accuracy)) {
    return { status: 'retry', title: 'We couldn’t verify your location', message: 'Turn on location services and move to an open area, then try again.', reason: 'Unusable location evidence', distance }
  }
  if (distance > session.radius + Math.max(input.accuracy, 100)) {
    return { status: 'retry', title: 'You appear to be outside class', message: `You’re about ${distance} m from the approved class area. Move closer and try again, or ask your faculty for help.`, reason: 'Location outside the class area', distance }
  }
  if (input.accuracy > 40 || distance > session.radius || session.radius - distance < 15 || !input.selfie) {
    const uncertainGps = input.accuracy > 40 || distance > session.radius || session.radius - distance < 15
    return {
      status: 'review',
      title: 'Almost there — needs a quick review',
      message: 'Your attendance has been submitted. Your faculty will review the uncertain signal; you have not been marked absent.',
      reason: uncertainGps ? 'GPS reading uncertain' : 'Selfie needs manual review',
      distance,
    }
  }
  return { status: 'recorded', title: 'You’re all checked in!', message: 'Your attendance has been recorded. Have a great class.', reason: 'Location and capture checks passed', distance }
}

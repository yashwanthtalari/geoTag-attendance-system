import { describe, expect, it } from 'vitest'
import { distanceInMeters, evaluateCheckIn } from './attendance'
import type { CheckInInput, ClassSession } from '../types'

const now = new Date('2026-12-17T09:05:00Z').getTime()
const session: ClassSession = {
  id: 'session-test', courseId: 'cs301', location: 'Test classroom',
  latitude: 17.4065, longitude: 78.4772, radius: 75,
  startTime: '9:00 AM', endTime: '9:50 AM', graceMinutes: 10, status: 'live',
}
const input: CheckInInput = {
  sessionId: session.id, latitude: session.latitude, longitude: session.longitude,
  accuracy: 12, capturedAt: now - 5_000, selfie: 'data:image/jpeg;base64,test',
}

describe('distanceInMeters', () => {
  it('returns zero for the same point', () => {
    expect(distanceInMeters(session.latitude, session.longitude, session.latitude, session.longitude)).toBe(0)
  })

  it('calculates a short haversine distance', () => {
    const distance = distanceInMeters(session.latitude, session.longitude, session.latitude + 0.001, session.longitude)
    expect(distance).toBeGreaterThan(109)
    expect(distance).toBeLessThan(113)
  })
})

describe('evaluateCheckIn', () => {
  it('records fresh, accurate evidence inside the class area', () => {
    const result = evaluateCheckIn(session, input, now)
    expect(result.status).toBe('recorded')
    expect(result.distance).toBe(0)
  })

  it('sends poor GPS accuracy to review rather than absence', () => {
    const result = evaluateCheckIn(session, { ...input, accuracy: 65 }, now)
    expect(result.status).toBe('review')
    expect(result.reason).toBe('GPS reading uncertain')
  })

  it('sends a boundary reading to review', () => {
    const result = evaluateCheckIn(session, { ...input, latitude: session.latitude + 0.00065 }, now)
    expect(result.distance).toBeGreaterThan(60)
    expect(result.distance).toBeLessThan(session.radius)
    expect(result.status).toBe('review')
  })

  it('offers another try for a clearly distant location', () => {
    const result = evaluateCheckIn(session, { ...input, latitude: session.latitude + 0.01 }, now)
    expect(result.status).toBe('retry')
    expect(result.title).toBe('You appear to be outside class')
  })

  it('rejects stale evidence without recording an absence', () => {
    const result = evaluateCheckIn(session, { ...input, capturedAt: now - 121_000 }, now)
    expect(result.status).toBe('retry')
    expect(result.reason).toBe('Stale location evidence')
  })

  it('does not approve a closed session', () => {
    const result = evaluateCheckIn({ ...session, status: 'ended' }, input, now)
    expect(result.status).toBe('retry')
    expect(result.reason).toBe('Session is not open')
  })

  it('routes a missing capture to human review', () => {
    const result = evaluateCheckIn(session, { ...input, selfie: undefined }, now)
    expect(result.status).toBe('review')
    expect(result.reason).toBe('Selfie needs manual review')
  })

  it('rejects unusable coordinates safely', () => {
    const result = evaluateCheckIn(session, { ...input, latitude: Number.NaN }, now)
    expect(result.status).toBe('retry')
    expect(result.reason).toBe('Unusable location evidence')
  })
})

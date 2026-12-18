import { describe, expect, it } from 'vitest'
import { parseRosterCsv } from './roster'

describe('parseRosterCsv', () => {
  it('maps names, roll numbers, and optional email to a course roster', () => {
    expect(parseRosterCsv('name,roll_number,email\n"Alex Morgan",CS2024-042,alex@example.edu', 'cs301')).toEqual([
      { id: 'student-cs2024-042', courseId: 'cs301', name: 'Alex Morgan', rollNumber: 'CS2024-042', email: 'alex@example.edu' },
    ])
  })

  it('supports quoted commas and alternate header names', () => {
    const students = parseRosterCsv('full name,student id\n"Morgan, Alex",A-42', 'cs305')
    expect(students[0]).toMatchObject({ name: 'Morgan, Alex', rollNumber: 'A-42', courseId: 'cs305' })
  })

  it('rejects duplicate roll numbers and missing required columns', () => {
    expect(() => parseRosterCsv('name,roll_number\nAlex,A-1\nSam,a-1', 'cs301')).toThrow(/Duplicate roll number/)
    expect(() => parseRosterCsv('name,email\nAlex,alex@example.edu', 'cs301')).toThrow(/Include columns/)
  })
})

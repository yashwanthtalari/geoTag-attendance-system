import type { StudentRosterEntry } from '../types'

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"' && line[index + 1] === '"' && quoted) { cell += '"'; index += 1 }
    else if (char === '"') quoted = !quoted
    else if (char === ',' && !quoted) { cells.push(cell.trim()); cell = '' }
    else cell += char
  }
  if (quoted) throw new Error('A quoted field is not closed. Check the CSV formatting.')
  cells.push(cell.trim())
  return cells
}

export function parseRosterCsv(text: string, courseId: string): StudentRosterEntry[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim())
  if (lines.length < 2) throw new Error('The CSV needs a header row and at least one student.')
  if (lines.length > 5001) throw new Error('The roster is too large. Upload at most 5,000 students at a time.')
  const headers = parseCsvLine(lines[0]).map(value => value.toLowerCase().replace(/[ _-]/g, ''))
  const nameIndex = headers.findIndex(value => ['name', 'studentname', 'fullname'].includes(value))
  const rollIndex = headers.findIndex(value => ['roll', 'rollnumber', 'studentid', 'studentnumber'].includes(value))
  const emailIndex = headers.findIndex(value => value === 'email' || value === 'emailaddress')
  if (nameIndex < 0 || rollIndex < 0) throw new Error('Include columns named name and roll_number (or student_id).')

  const seen = new Set<string>()
  const students = lines.slice(1).map((line, index) => {
    const cells = parseCsvLine(line)
    const name = cells[nameIndex]?.trim()
    const rollNumber = cells[rollIndex]?.trim()
    if (!name || !rollNumber) throw new Error(`Row ${index + 2} needs both a student name and roll number.`)
    const key = rollNumber.toLowerCase()
    if (seen.has(key)) throw new Error(`Duplicate roll number "${rollNumber}" on row ${index + 2}.`)
    seen.add(key)
    const email = emailIndex >= 0 ? cells[emailIndex]?.trim() : ''
    return { id: `student-${key.replace(/[^a-z0-9]+/g, '-')}`, courseId, name, rollNumber, ...(email ? { email } : {}) }
  })
  return students
}

export function rosterTemplateCsv() {
  return 'name,roll_number,email\nAarav Sharma,CS2024-001,aarav@example.edu\n'
}

import type { AttendanceRecord, ClassSession, Course, StudentRosterEntry } from './types'

export const courses: Course[] = [
  { id: 'cs301', code: 'CS 301', title: 'Data Structures & Algorithms', instructor: 'Sample faculty', schedule: 'Mon, Wed, Fri · 9:00 AM', room: 'Innovation Hall · 204', studentCount: 48, color: '#dce9c4' },
  { id: 'cs305', code: 'CS 305', title: 'Database Management Systems', instructor: 'Sample faculty', schedule: 'Tue, Thu · 11:00 AM', room: 'Technology Center · 112', studentCount: 36, color: '#dce7f2' },
  { id: 'cs412', code: 'CS 412', title: 'Human–Computer Interaction', instructor: 'Sample faculty', schedule: 'Mon, Thu · 2:00 PM', room: 'Design Studio · 3A', studentCount: 28, color: '#f0e2cc' },
]

export const initialSessions: ClassSession[] = [
  { id: 'session-live', courseId: 'cs301', location: 'Innovation Hall · Room 204', latitude: 17.4065, longitude: 78.4772, radius: 75, startTime: '9:00 AM', endTime: '9:50 AM', graceMinutes: 10, status: 'live' },
  { id: 'session-next', courseId: 'cs412', location: 'Design Studio · 3A', latitude: 17.4072, longitude: 78.4781, radius: 60, startTime: '2:00 PM', endTime: '2:50 PM', graceMinutes: 10, status: 'scheduled' },
  { id: 'session-past', courseId: 'cs305', location: 'Technology Center · 112', latitude: 17.4059, longitude: 78.4768, radius: 80, startTime: '11:00 AM', endTime: '11:50 AM', graceMinutes: 10, status: 'ended' },
]

const recordedNames = [
  ['s01', 'Aarav Sharma', 22, 12], ['s02', 'Diya Patel', 35, 16], ['s04', 'Ananya Iyer', 18, 9],
  ['s05', 'Kabir Singh', 41, 18], ['s07', 'Arjun Reddy', 29, 11], ['s08', 'Ishita Kapoor', 47, 20],
  ['s10', 'Sanya Malhotra', 32, 14], ['s11', 'Aditya Verma', 26, 10], ['s13', 'Dev Khanna', 16, 8],
  ['s14', 'Riya Bansal', 38, 14], ['s15', 'Neel Kulkarni', 44, 17], ['s16', 'Tara Menon', 20, 9],
  ['s17', 'Yuvraj Gill', 53, 21], ['s18', 'Zoya Khan', 31, 12], ['s19', 'Kian Desai', 24, 10],
  ['s20', 'Avni Shah', 48, 15], ['s21', 'Reyansh Bose', 19, 7], ['s22', 'Kiara Dutta', 40, 19],
  ['s23', 'Ayaan Qureshi', 28, 12], ['s24', 'Myra Pillai', 52, 18], ['s25', 'Vivaan Chauhan', 34, 11],
  ['s26', 'Anika Das', 21, 8], ['s27', 'Shaurya Jain', 46, 16], ['s28', 'Navya Sinha', 37, 13],
  ['s29', 'Dhruv Bhat', 27, 10], ['s30', 'Aisha Saxena', 43, 17], ['s31', 'Krish Chawla', 18, 8],
  ['s32', 'Ira Ghosh', 50, 20], ['s33', 'Arnav Kaur', 30, 11], ['s34', 'Sai Prasad', 39, 15],
  ['s35', 'Jhanvi Thakur', 23, 9], ['s36', 'Om Chandra', 45, 18],
]

const generatedRecords: AttendanceRecord[] = recordedNames.map(([studentId, studentName, distance, accuracy], index) => ({
  id: `record-${studentId}`, sessionId: 'session-live', studentId: String(studentId), studentName: String(studentName),
  rollNumber: `CS2024-${String(index + 1).padStart(3, '0')}`,
  timestamp: `9:${String(2 + (index % 14)).padStart(2, '0')} AM`, status: 'recorded', distance: Number(distance), accuracy: Number(accuracy), verification: 'automatic',
}))

generatedRecords.push(
  { id: 'record-s03', sessionId: 'session-live', studentId: 's03', studentName: 'Rohan Mehta', rollNumber: 'CS2024-037', timestamp: '9:16 AM', status: 'review', distance: 68, accuracy: 44, verification: 'automatic', reason: 'GPS reading uncertain' },
  { id: 'record-s06', sessionId: 'session-live', studentId: 's06', studentName: 'Meera Nair', rollNumber: 'CS2024-038', timestamp: '9:17 AM', status: 'review', distance: 54, accuracy: 22, verification: 'automatic', reason: 'Selfie could not be matched confidently', appeal: 'The classroom has weak GPS reception. I was seated near the window.' },
  { id: 'record-s09', sessionId: 'session-live', studentId: 's09', studentName: 'Vihaan Joshi', rollNumber: 'CS2024-039', timestamp: '9:18 AM', status: 'retry', distance: 186, accuracy: 28, verification: 'automatic', reason: 'Location outside the class area' },
  { id: 'record-s12', sessionId: 'session-live', studentId: 's12', studentName: 'Nisha Rao', rollNumber: 'CS2024-040', timestamp: '9:19 AM', status: 'pending', distance: 0, accuracy: 0, verification: 'pending', reason: 'Waiting for connection' },
)

export const initialRecords: AttendanceRecord[] = generatedRecords

export const currentStudent = {
  id: 'student-current',
  name: 'Alex Morgan',
  rollNumber: 'CS2024-042',
  initials: 'AM',
}

const additionalStudents: StudentRosterEntry[] = [
  { id: 'seed-033', courseId: 'cs301', name: 'Demo student 033', rollNumber: 'CS2024-033' }, { id: 'seed-034', courseId: 'cs301', name: 'Demo student 034', rollNumber: 'CS2024-034' },
  { id: 'seed-035', courseId: 'cs301', name: 'Demo student 035', rollNumber: 'CS2024-035' }, { id: 'seed-036', courseId: 'cs301', name: 'Demo student 036', rollNumber: 'CS2024-036' },
  { id: 's41', courseId: 'cs301', name: 'Lakshmi Bhatt', rollNumber: 'CS2024-041' }, { id: 'student-current', courseId: 'cs301', name: 'Alex Morgan', rollNumber: 'CS2024-042' },
  { id: 's43', courseId: 'cs301', name: 'Nitin Menon', rollNumber: 'CS2024-043' }, { id: 's44', courseId: 'cs301', name: 'Pooja Rane', rollNumber: 'CS2024-044' },
  { id: 's45', courseId: 'cs301', name: 'Rahul Kadam', rollNumber: 'CS2024-045' }, { id: 's46', courseId: 'cs301', name: 'Simran Kaur', rollNumber: 'CS2024-046' },
  { id: 's47', courseId: 'cs301', name: 'Varun Pillai', rollNumber: 'CS2024-047' }, { id: 's48', courseId: 'cs301', name: 'Zara Sheikh', rollNumber: 'CS2024-048' },
]

const initialCs301Roster: StudentRosterEntry[] = initialRecords.map(record => ({ id: record.studentId, courseId: 'cs301', name: record.studentName, rollNumber: record.rollNumber }))

export const initialRosters: Record<string, StudentRosterEntry[]> = {
  cs301: [...new Map([...initialCs301Roster, ...additionalStudents].map(student => [student.id, student] as const)).values()],
  cs305: [],
  cs412: [],
}

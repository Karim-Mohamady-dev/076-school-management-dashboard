export interface Student {
  id: string
  name: string
  grade: string
  className: string
  guardian: string
  phone: string
}

export interface Teacher {
  id: string
  name: string
  subject: string
  email: string
  phone: string
}

export interface ClassRoom {
  id: string
  name: string
  grade: string
  teacherId: string
  room: string
}

export type AttendanceStatus = 'present' | 'absent' | 'late'

export interface AttendanceRecord {
  date: string
  studentId: string
  status: AttendanceStatus
}

export interface Grade {
  id: string
  studentId: string
  subject: string
  score: number
  date: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  date: string
}

export const subjects = ['Mathematics', 'Science', 'English', 'History', 'Art', 'Physical education']
export const grades = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6']

export const seedTeachers: Teacher[] = [
  { id: 't1', name: 'Mona Khalil', subject: 'Mathematics', email: 'mona.khalil@schoolwise.edu', phone: '01011112221' },
  { id: 't2', name: 'Hassan Ali', subject: 'Science', email: 'hassan.ali@schoolwise.edu', phone: '01011112222' },
  { id: 't3', name: 'Nadia Farouk', subject: 'English', email: 'nadia.farouk@schoolwise.edu', phone: '01011112223' },
  { id: 't4', name: 'Omar Said', subject: 'History', email: 'omar.said@schoolwise.edu', phone: '01011112224' },
]

export const seedClasses: ClassRoom[] = [
  { id: 'c1', name: '1-A', grade: 'Grade 1', teacherId: 't1', room: 'Room 101' },
  { id: 'c2', name: '2-B', grade: 'Grade 2', teacherId: 't2', room: 'Room 203' },
  { id: 'c3', name: '3-A', grade: 'Grade 3', teacherId: 't3', room: 'Room 305' },
]

export const seedStudents: Student[] = [
  { id: 's1', name: 'Youssef Ahmed', grade: 'Grade 1', className: '1-A', guardian: 'Ahmed Youssef', phone: '01022223331' },
  { id: 's2', name: 'Mariam Hany', grade: 'Grade 1', className: '1-A', guardian: 'Hany Mariam', phone: '01022223332' },
  { id: 's3', name: 'Karim Adel', grade: 'Grade 2', className: '2-B', guardian: 'Adel Karim', phone: '01022223333' },
  { id: 's4', name: 'Lina Omar', grade: 'Grade 2', className: '2-B', guardian: 'Omar Lina', phone: '01022223334' },
  { id: 's5', name: 'Adam Nabil', grade: 'Grade 3', className: '3-A', guardian: 'Nabil Adam', phone: '01022223335' },
  { id: 's6', name: 'Jana Mostafa', grade: 'Grade 3', className: '3-A', guardian: 'Mostafa Jana', phone: '01022223336' },
  { id: 's7', name: 'Ziad Tarek', grade: 'Grade 1', className: '1-A', guardian: 'Tarek Ziad', phone: '01022223337' },
]

export const seedGrades: Grade[] = [
  { id: 'g1', studentId: 's1', subject: 'Mathematics', score: 87, date: '2026-11-20' },
  { id: 'g2', studentId: 's2', subject: 'Mathematics', score: 92, date: '2026-11-20' },
  { id: 'g3', studentId: 's3', subject: 'Science', score: 78, date: '2026-11-19' },
  { id: 'g4', studentId: 's5', subject: 'English', score: 84, date: '2026-11-19' },
  { id: 'g5', studentId: 's6', subject: 'Mathematics', score: 95, date: '2026-11-18' },
]

export const seedAnnouncements: Announcement[] = [
  { id: 'a1', title: 'Parent teacher meeting on Thursday', body: 'Parents are invited to meet teachers between 4pm and 7pm in the main hall.', date: '2026-11-24' },
  { id: 'a2', title: 'Science fair registration opens', body: 'Students in grades 3 to 6 can register their science fair project at the office.', date: '2026-11-22' },
  { id: 'a3', title: 'Library hours extended', body: 'The library is now open until 5pm on school days.', date: '2026-11-20' },
]

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

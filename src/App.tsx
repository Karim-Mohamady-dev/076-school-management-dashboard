import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  BookOpen,
  CalendarCheck,
  ChalkboardTeacher,
  GraduationCap,
  MagnifyingGlass,
  Megaphone,
  PencilSimple,
  Plus,
  SquaresFour,
  Trash,
  Translate,
  Users,
} from '@phosphor-icons/react'
import { Badge, EmptyState, Field, Modal, StatCard } from './components/ui.tsx'
import { formatDate, formatNumber, t, type Lang } from './lib/i18n.ts'
import {
  grades as gradeNames,
  seedAnnouncements,
  seedClasses,
  seedGrades,
  seedStudents,
  seedTeachers,
  subjects,
  todayISO,
  uid,
  type Announcement,
  type AttendanceRecord,
  type AttendanceStatus,
  type ClassRoom,
  type Grade,
  type Student,
  type Teacher,
} from './lib/data.ts'

type View = 'dashboard' | 'students' | 'teachers' | 'classes' | 'attendance' | 'grades' | 'announcements'

function useStoredState<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable */
    }
  }, [key, value])
  return [value, setValue]
}

export default function App() {
  const [lang, setLang] = useStoredState<Lang>('076-school-lang', 'en')
  const [students, setStudents] = useStoredState<Student[]>('076-school-students', seedStudents)
  const [teachers, setTeachers] = useStoredState<Teacher[]>('076-school-teachers', seedTeachers)
  const [classes, setClasses] = useStoredState<ClassRoom[]>('076-school-classes', seedClasses)
  const [attendance, setAttendance] = useStoredState<AttendanceRecord[]>('076-school-attendance', [] as AttendanceRecord[])
  const [gradeList, setGradeList] = useStoredState<Grade[]>('076-school-grades', seedGrades)
  const [announcements, setAnnouncements] = useStoredState<Announcement[]>('076-school-announcements', seedAnnouncements)
  const [view, setView] = useState<View>('dashboard')
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [attDate, setAttDate] = useState(todayISO())
  const [attClass, setAttClass] = useState('all')
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({})
  const [draftLoadedFor, setDraftLoadedFor] = useState('')
  const [studentOpen, setStudentOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [studentForm, setStudentForm] = useState({ name: '', grade: gradeNames[0], className: '', guardian: '', phone: '' })
  const [studentError, setStudentError] = useState('')
  const [teacherOpen, setTeacherOpen] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null)
  const [teacherForm, setTeacherForm] = useState({ name: '', subject: subjects[0], email: '', phone: '' })
  const [teacherError, setTeacherError] = useState('')
  const [classOpen, setClassOpen] = useState(false)
  const [classForm, setClassForm] = useState({ name: '', grade: gradeNames[0], teacherId: '', room: '' })
  const [classError, setClassError] = useState('')
  const [gradeOpen, setGradeOpen] = useState(false)
  const [gradeForm, setGradeForm] = useState({ studentId: '', subject: subjects[0], score: '' })
  const [gradeError, setGradeError] = useState('')
  const [annOpen, setAnnOpen] = useState(false)
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null)
  const [annForm, setAnnForm] = useState({ title: '', body: '' })
  const [annError, setAnnError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'student' | 'teacher' | 'class' | 'grade' | 'announcement'; id: string } | null>(null)
  const [toast, setToast] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 350)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const tr = (key: string) => t(lang, key)
  const teacherById = useMemo(() => new Map(teachers.map((x) => [x.id, x])), [teachers])
  const studentById = useMemo(() => new Map(students.map((x) => [x.id, x])), [students])

  const todayRecords = attendance.filter((r) => r.date === todayISO())
  const presentToday = todayRecords.filter((r) => r.status === 'present').length
  const attendanceRate = todayRecords.length ? Math.round((presentToday / todayRecords.length) * 100) : 0
  const avgGrade = gradeList.length ? Math.round(gradeList.reduce((s, g) => s + g.score, 0) / gradeList.length) : 0

  const studentsPerClass = classes.map((c) => ({
    name: c.name,
    count: students.filter((s) => s.className === c.name).length,
  }))
  const maxPerClass = Math.max(1, ...studentsPerClass.map((c) => c.count))

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase()
    return (!q || s.name.toLowerCase().includes(q) || s.guardian.toLowerCase().includes(q)) && (classFilter === 'all' || s.className === classFilter)
  })

  const filteredTeachers = teachers.filter((x) => {
    const q = search.trim().toLowerCase()
    return !q || x.name.toLowerCase().includes(q) || x.subject.toLowerCase().includes(q)
  })

  const attStudents = students.filter((s) => attClass === 'all' || s.className === attClass)
  const draftKey = `${attDate}|${attClass}`
  useEffect(() => {
    if (draftLoadedFor === draftKey) return
    const map: Record<string, AttendanceStatus> = {}
    attendance
      .filter((r) => r.date === attDate)
      .forEach((r) => {
        map[r.studentId] = r.status
      })
    setDraft(map)
    setDraftLoadedFor(draftKey)
  }, [draftKey, draftLoadedFor, attDate, attendance])

  function saveAttendance() {
    setAttendance((prev) => {
      const kept = prev.filter((r) => r.date !== attDate)
      const next = Object.entries(draft).map(([studentId, status]) => ({ date: attDate, studentId, status }))
      return [...kept, ...next]
    })
    setToast(tr('attendance.saved'))
  }

  function saveStudent() {
    if (!studentForm.name.trim() || !studentForm.className.trim()) {
      setStudentError(tr('common.required'))
      return
    }
    const student: Student = {
      id: editingStudent?.id ?? uid(),
      name: studentForm.name.trim(),
      grade: studentForm.grade,
      className: studentForm.className.trim(),
      guardian: studentForm.guardian.trim(),
      phone: studentForm.phone.trim(),
    }
    setStudents((prev) => (editingStudent ? prev.map((s) => (s.id === editingStudent.id ? student : s)) : [student, ...prev]))
    setStudentOpen(false)
    setToast(tr('common.saved'))
  }

  function saveTeacher() {
    if (!teacherForm.name.trim()) {
      setTeacherError(tr('common.required'))
      return
    }
    const teacher: Teacher = {
      id: editingTeacher?.id ?? uid(),
      name: teacherForm.name.trim(),
      subject: teacherForm.subject,
      email: teacherForm.email.trim(),
      phone: teacherForm.phone.trim(),
    }
    setTeachers((prev) => (editingTeacher ? prev.map((x) => (x.id === editingTeacher.id ? teacher : x)) : [teacher, ...prev]))
    setTeacherOpen(false)
    setToast(tr('common.saved'))
  }

  function saveClass() {
    if (!classForm.name.trim() || !classForm.room.trim() || !classForm.teacherId) {
      setClassError(tr('common.required'))
      return
    }
    const room: ClassRoom = {
      id: uid(),
      name: classForm.name.trim(),
      grade: classForm.grade,
      teacherId: classForm.teacherId,
      room: classForm.room.trim(),
    }
    setClasses((prev) => [room, ...prev])
    setClassOpen(false)
    setToast(tr('common.saved'))
  }

  function saveGrade() {
    const score = Number(gradeForm.score)
    if (!gradeForm.studentId) {
      setGradeError(tr('common.required'))
      return
    }
    if (gradeForm.score.trim() === '' || Number.isNaN(score) || score < 0 || score > 100) {
      setGradeError(tr('common.mustBeNumber'))
      return
    }
    const grade: Grade = { id: uid(), studentId: gradeForm.studentId, subject: gradeForm.subject, score, date: todayISO() }
    setGradeList((prev) => [grade, ...prev])
    setGradeOpen(false)
    setToast(tr('common.saved'))
  }

  function saveAnnouncement() {
    if (!annForm.title.trim() || !annForm.body.trim()) {
      setAnnError(tr('common.required'))
      return
    }
    const ann: Announcement = {
      id: editingAnn?.id ?? uid(),
      title: annForm.title.trim(),
      body: annForm.body.trim(),
      date: editingAnn?.date ?? todayISO(),
    }
    setAnnouncements((prev) => (editingAnn ? prev.map((a) => (a.id === editingAnn.id ? ann : a)) : [ann, ...prev]))
    setAnnOpen(false)
    setToast(tr('common.saved'))
  }

  function confirmDelete() {
    if (!deleteTarget) return
    if (deleteTarget.kind === 'student') setStudents((prev) => prev.filter((s) => s.id !== deleteTarget.id))
    if (deleteTarget.kind === 'teacher') setTeachers((prev) => prev.filter((x) => x.id !== deleteTarget.id))
    if (deleteTarget.kind === 'class') setClasses((prev) => prev.filter((c) => c.id !== deleteTarget.id))
    if (deleteTarget.kind === 'grade') setGradeList((prev) => prev.filter((g) => g.id !== deleteTarget.id))
    if (deleteTarget.kind === 'announcement') setAnnouncements((prev) => prev.filter((a) => a.id !== deleteTarget.id))
    setDeleteTarget(null)
    setToast(tr('common.deleted'))
  }

  const studentAvg = (id: string) => {
    const list = gradeList.filter((g) => g.studentId === id)
    return list.length ? Math.round(list.reduce((s, g) => s + g.score, 0) / list.length) : null
  }

  const navItems: { id: View; icon: ReactNode }[] = [
    { id: 'dashboard', icon: <SquaresFour size={20} /> },
    { id: 'students', icon: <Users size={20} /> },
    { id: 'teachers', icon: <ChalkboardTeacher size={20} /> },
    { id: 'classes', icon: <BookOpen size={20} /> },
    { id: 'attendance', icon: <CalendarCheck size={20} /> },
    { id: 'grades', icon: <GraduationCap size={20} /> },
    { id: 'announcements', icon: <Megaphone size={20} /> },
  ]

  return (
    <div className="min-h-screen flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg">{tr('common.search')}</a>
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[#181818] text-white p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-2 py-4">
          <span className="accent-bg rounded-xl p-2 inline-flex"><GraduationCap size={22} /></span>
          <div>
            <p className="text-lg font-semibold">{tr('app.name')}</p>
            <p className="text-xs font-normal text-neutral-400">{tr('app.tagline')}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-2 mt-4" aria-label="Main">
          {navItems.map((item) => (
            <button key={item.id} type="button" className={`nav-item ${view === item.id ? 'nav-item-active' : ''}`} onClick={() => setView(item.id)} aria-current={view === item.id ? 'page' : undefined}>
              {item.icon}
              {tr(`nav.${item.id}`)}
            </button>
          ))}
        </nav>
        <p className="mt-auto text-xs font-normal text-neutral-400 px-2">{tr('app.demo')}</p>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#F5F5F5]/90 backdrop-blur border-b border-neutral-200 px-4 py-4">
          <div className="flex items-center gap-4 max-w-7xl mx-auto">
            <span className="md:hidden accent-bg text-white rounded-xl p-2 inline-flex"><GraduationCap size={20} /></span>
            <h1 className="text-2xl font-semibold hidden sm:block">{tr(`nav.${view}`)}</h1>
            <div className="flex-1" />
            <div className="relative hidden sm:block w-64">
              <MagnifyingGlass size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-neutral-400" />
              <input className="input !ps-8" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr('app.searchPlaceholder')} aria-label={tr('common.search')} />
            </div>
            <button type="button" className="btn-ghost" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label={tr('app.language')}>
              <Translate size={18} />
              {lang === 'en' ? 'العربية' : 'English'}
            </button>
          </div>
          <nav className="md:hidden flex gap-2 overflow-x-auto mt-4 pb-1" aria-label="Main">
            {navItems.map((item) => (
              <button key={item.id} type="button" className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${view === item.id ? 'accent-bg text-white' : 'bg-white border border-neutral-200'}`} onClick={() => setView(item.id)}>
                {tr(`nav.${item.id}`)}
              </button>
            ))}
          </nav>
        </header>

        <main id="main" className="flex-1 px-4 py-8">
          <div className="max-w-7xl mx-auto">
            {!loaded ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
                {[0, 1, 2, 3].map((i) => <div key={i} className="card p-4 h-24 animate-pulse bg-neutral-100" />)}
              </div>
            ) : view === 'dashboard' ? (
              <div className="flex flex-col gap-4">
                <p className="text-base font-normal text-neutral-500">{tr('dashboard.subtitle')}</p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label={tr('dashboard.students')} value={formatNumber(lang, students.length)} icon={<Users size={20} />} />
                  <StatCard label={tr('dashboard.teachers')} value={formatNumber(lang, teachers.length)} icon={<ChalkboardTeacher size={20} />} />
                  <StatCard label={tr('dashboard.classes')} value={formatNumber(lang, classes.length)} icon={<BookOpen size={20} />} />
                  <StatCard label={tr('dashboard.attendanceToday')} value={todayRecords.length ? `${formatNumber(lang, attendanceRate)}%` : '—'} icon={<CalendarCheck size={20} />} />
                </div>
                <div className="grid lg:grid-cols-2 gap-4">
                  <section className="card p-4" aria-label={tr('classes.title')}>
                    <h2 className="text-xl font-semibold mb-4">{tr('classes.title')}</h2>
                    <ul className="flex flex-col gap-4">
                      {studentsPerClass.map((c) => (
                        <li key={c.name}>
                          <div className="flex justify-between text-sm font-medium mb-2"><span>{c.name}</span><span>{formatNumber(lang, c.count)} {tr('classes.students')}</span></div>
                          <div className="h-2 rounded-full bg-neutral-100 overflow-hidden"><div className="h-full accent-bg rounded-full" style={{ width: `${Math.round((c.count / maxPerClass) * 100)}%` }} /></div>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm font-normal text-neutral-500 mt-4">{tr('dashboard.gradeAverage')}: {gradeList.length ? `${formatNumber(lang, avgGrade)} / 100` : '—'}</p>
                  </section>
                  <section className="card p-4" aria-label={tr('dashboard.latestAnnouncements')}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold">{tr('dashboard.latestAnnouncements')}</h2>
                      <button type="button" className="btn-ghost" onClick={() => setView('announcements')}>{tr('announcements.title')}</button>
                    </div>
                    {announcements.length === 0 ? (
                      <EmptyState title={tr('announcements.emptyTitle')} body={tr('announcements.emptyBody')} />
                    ) : (
                      <ul className="flex flex-col divide-y divide-neutral-100">
                        {announcements.slice(0, 3).map((a) => (
                          <li key={a.id} className="py-3">
                            <p className="text-base font-semibold">{a.title}</p>
                            <p className="text-sm font-normal text-neutral-500 mt-1">{a.body}</p>
                            <p className="text-xs font-normal text-neutral-400 mt-1">{formatDate(lang, a.date)}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            ) : view === 'students' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('students.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingStudent(null); setStudentForm({ name: '', grade: gradeNames[0], className: classes[0]?.name ?? '', guardian: '', phone: '' }); setStudentError(''); setStudentOpen(true) }}><Plus size={18} />{tr('students.addStudent')}</button>
                </div>
                <div className="flex flex-wrap gap-4">
                  <select className="input !w-auto" value={classFilter} onChange={(e) => setClassFilter(e.target.value)} aria-label={tr('students.class')}>
                    <option value="all">{tr('common.all')}</option>
                    {classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                  {(search || classFilter !== 'all') && (
                    <button type="button" className="btn-ghost" onClick={() => { setSearch(''); setClassFilter('all') }}>{tr('common.clearFilters')}</button>
                  )}
                </div>
                {filteredStudents.length === 0 ? (
                  <EmptyState title={search || classFilter !== 'all' ? tr('common.noResults') : tr('students.emptyTitle')} body={search || classFilter !== 'all' ? tr('common.noResultsBody') : tr('students.emptyBody')} actionLabel={tr('students.addStudent')} onAction={() => { setEditingStudent(null); setStudentForm({ name: '', grade: gradeNames[0], className: classes[0]?.name ?? '', guardian: '', phone: '' }); setStudentError(''); setStudentOpen(true) }} />
                ) : (
                  <div className="card overflow-x-auto">
                    <table className="w-full min-w-[680px] text-sm">
                      <thead>
                        <tr className="text-start text-neutral-500 border-b border-neutral-100">
                          <th className="text-start font-medium p-4">{tr('students.name')}</th>
                          <th className="text-start font-medium p-4">{tr('students.grade')}</th>
                          <th className="text-start font-medium p-4">{tr('students.class')}</th>
                          <th className="text-start font-medium p-4">{tr('students.guardian')}</th>
                          <th className="text-start font-medium p-4">{tr('grades.average')}</th>
                          <th className="text-start font-medium p-4">{tr('common.actions')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map((s) => (
                          <tr key={s.id} className="border-b border-neutral-100 last:border-0">
                            <td className="p-4 font-medium">{s.name}</td>
                            <td className="p-4">{s.grade}</td>
                            <td className="p-4">{s.className}</td>
                            <td className="p-4">{s.guardian}</td>
                            <td className="p-4">{studentAvg(s.id) !== null ? `${formatNumber(lang, studentAvg(s.id) as number)} / 100` : '—'}</td>
                            <td className="p-4">
                              <div className="flex gap-2">
                                <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingStudent(s); setStudentForm({ name: s.name, grade: s.grade, className: s.className, guardian: s.guardian, phone: s.phone }); setStudentError(''); setStudentOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
                                <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'student', id: s.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : view === 'teachers' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('teachers.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingTeacher(null); setTeacherForm({ name: '', subject: subjects[0], email: '', phone: '' }); setTeacherError(''); setTeacherOpen(true) }}><Plus size={18} />{tr('teachers.addTeacher')}</button>
                </div>
                {filteredTeachers.length === 0 ? (
                  <EmptyState title={search ? tr('common.noResults') : tr('teachers.emptyTitle')} body={search ? tr('common.noResultsBody') : tr('teachers.emptyBody')} actionLabel={tr('teachers.addTeacher')} onAction={() => { setEditingTeacher(null); setTeacherForm({ name: '', subject: subjects[0], email: '', phone: '' }); setTeacherError(''); setTeacherOpen(true) }} />
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredTeachers.map((x) => (
                      <article key={x.id} className="card p-4">
                        <p className="text-base font-semibold">{x.name}</p>
                        <p className="text-sm font-normal text-neutral-500 mt-1">{x.subject}</p>
                        <p className="text-sm font-normal text-neutral-500">{x.email}</p>
                        <p className="text-sm font-normal text-neutral-500">{x.phone}</p>
                        <div className="flex gap-2 mt-4">
                          <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingTeacher(x); setTeacherForm({ name: x.name, subject: x.subject, email: x.email, phone: x.phone }); setTeacherError(''); setTeacherOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
                          <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'teacher', id: x.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : view === 'classes' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('classes.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setClassForm({ name: '', grade: gradeNames[0], teacherId: teachers[0]?.id ?? '', room: '' }); setClassError(''); setClassOpen(true) }}><Plus size={18} />{tr('classes.addClass')}</button>
                </div>
                {classes.length === 0 ? (
                  <EmptyState title={tr('classes.emptyTitle')} body={tr('classes.emptyBody')} actionLabel={tr('classes.addClass')} onAction={() => { setClassForm({ name: '', grade: gradeNames[0], teacherId: teachers[0]?.id ?? '', room: '' }); setClassError(''); setClassOpen(true) }} />
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {classes.map((c) => (
                      <article key={c.id} className="card p-4">
                        <div className="flex items-center gap-4">
                          <p className="text-lg font-semibold">{c.name}</p>
                          <Badge tone="accent">{c.grade}</Badge>
                          <button type="button" className="btn-ghost !p-2 ms-auto" onClick={() => setDeleteTarget({ kind: 'class', id: c.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                        </div>
                        <p className="text-sm font-normal text-neutral-500 mt-2">{tr('classes.teacher')}: {teacherById.get(c.teacherId)?.name ?? '—'}</p>
                        <p className="text-sm font-normal text-neutral-500">{tr('classes.room')}: {c.room}</p>
                        <p className="text-sm font-semibold mt-2">{formatNumber(lang, students.filter((s) => s.className === c.name).length)} {tr('classes.students')}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : view === 'attendance' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('attendance.subtitle')}</p>
                  <input type="date" className="input !w-auto" value={attDate} onChange={(e) => setAttDate(e.target.value)} aria-label={tr('attendance.date')} />
                  <select className="input !w-auto" value={attClass} onChange={(e) => setAttClass(e.target.value)} aria-label={tr('students.class')}>
                    <option value="all">{tr('common.all')}</option>
                    {classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                  <button type="button" className="btn-ghost" onClick={() => setDraft(Object.fromEntries(attStudents.map((s) => [s.id, 'present' as AttendanceStatus])))}>{tr('attendance.markAll')}</button>
                  <button type="button" className="btn-accent" onClick={saveAttendance}>{tr('attendance.save')}</button>
                </div>
                <div className="card overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead>
                      <tr className="text-start text-neutral-500 border-b border-neutral-100">
                        <th className="text-start font-medium p-4">{tr('students.name')}</th>
                        <th className="text-start font-medium p-4">{tr('students.class')}</th>
                        <th className="text-start font-medium p-4">{tr('attendance.present')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attStudents.map((s) => (
                        <tr key={s.id} className="border-b border-neutral-100 last:border-0">
                          <td className="p-4 font-medium">{s.name}</td>
                          <td className="p-4">{s.className}</td>
                          <td className="p-4">
                            <div className="flex gap-2">
                              {(['present', 'absent', 'late'] as AttendanceStatus[]).map((st) => (
                                <button key={st} type="button" className={draft[s.id] === st ? 'btn-accent' : 'btn-ghost'} onClick={() => setDraft((prev) => ({ ...prev, [s.id]: st }))}>
                                  {tr(`attendance.${st}`)}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {attStudents.length === 0 ? <EmptyState title={tr('students.emptyTitle')} body={tr('students.emptyBody')} /> : null}
              </div>
            ) : view === 'grades' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('grades.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setGradeForm({ studentId: students[0]?.id ?? '', subject: subjects[0], score: '' }); setGradeError(''); setGradeOpen(true) }}><Plus size={18} />{tr('grades.addGrade')}</button>
                </div>
                {gradeList.length === 0 ? (
                  <EmptyState title={tr('grades.emptyTitle')} body={tr('grades.emptyBody')} actionLabel={tr('grades.addGrade')} onAction={() => { setGradeForm({ studentId: students[0]?.id ?? '', subject: subjects[0], score: '' }); setGradeError(''); setGradeOpen(true) }} />
                ) : (
                  <div className="card overflow-x-auto">
                    <table className="w-full min-w-[600px] text-sm">
                      <thead>
                        <tr className="text-start text-neutral-500 border-b border-neutral-100">
                          <th className="text-start font-medium p-4">{tr('grades.student')}</th>
                          <th className="text-start font-medium p-4">{tr('grades.subject')}</th>
                          <th className="text-start font-medium p-4">{tr('grades.score')}</th>
                          <th className="text-start font-medium p-4">{tr('attendance.date')}</th>
                          <th className="text-start font-medium p-4">{tr('common.actions')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {gradeList.map((g) => (
                          <tr key={g.id} className="border-b border-neutral-100 last:border-0">
                            <td className="p-4 font-medium">{studentById.get(g.studentId)?.name ?? g.studentId}</td>
                            <td className="p-4">{g.subject}</td>
                            <td className="p-4 font-semibold">{formatNumber(lang, g.score)} / 100</td>
                            <td className="p-4">{formatDate(lang, g.date)}</td>
                            <td className="p-4">
                              <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'grade', id: g.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('announcements.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingAnn(null); setAnnForm({ title: '', body: '' }); setAnnError(''); setAnnOpen(true) }}><Plus size={18} />{tr('announcements.addAnnouncement')}</button>
                </div>
                {announcements.length === 0 ? (
                  <EmptyState title={tr('announcements.emptyTitle')} body={tr('announcements.emptyBody')} actionLabel={tr('announcements.addAnnouncement')} onAction={() => { setEditingAnn(null); setAnnForm({ title: '', body: '' }); setAnnError(''); setAnnOpen(true) }} />
                ) : (
                  <div className="flex flex-col gap-4">
                    {announcements.map((a) => (
                      <article key={a.id} className="card p-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <p className="text-lg font-semibold flex-1">{a.title}</p>
                          <span className="text-xs font-normal text-neutral-500">{formatDate(lang, a.date)}</span>
                          <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingAnn(a); setAnnForm({ title: a.title, body: a.body }); setAnnError(''); setAnnOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
                          <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'announcement', id: a.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                        </div>
                        <p className="text-sm font-normal text-neutral-500 mt-2">{a.body}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
        <footer className="px-4 py-4 text-center text-xs font-normal text-neutral-500">{tr('app.name')} · {tr('app.demo')}</footer>
      </div>

      {studentOpen && (
        <Modal title={editingStudent ? tr('students.editStudent') : tr('students.addStudent')} onClose={() => setStudentOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveStudent() }}>
            <Field label={tr('students.name')} error={studentError}>
              <input className={`input ${studentError ? 'input-error' : ''}`} value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('students.grade')}>
                <select className="input" value={studentForm.grade} onChange={(e) => setStudentForm({ ...studentForm, grade: e.target.value })}>
                  {gradeNames.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
              <Field label={tr('students.class')}>
                <input className="input" value={studentForm.className} onChange={(e) => setStudentForm({ ...studentForm, className: e.target.value })} placeholder="1-A" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('students.guardian')}>
                <input className="input" value={studentForm.guardian} onChange={(e) => setStudentForm({ ...studentForm, guardian: e.target.value })} />
              </Field>
              <Field label={tr('students.phone')}>
                <input className="input" value={studentForm.phone} onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setStudentOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {teacherOpen && (
        <Modal title={editingTeacher ? tr('teachers.editTeacher') : tr('teachers.addTeacher')} onClose={() => setTeacherOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveTeacher() }}>
            <Field label={tr('teachers.name')} error={teacherError}>
              <input className={`input ${teacherError ? 'input-error' : ''}`} value={teacherForm.name} onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })} />
            </Field>
            <Field label={tr('teachers.subject')}>
              <select className="input" value={teacherForm.subject} onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })}>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('teachers.email')}>
                <input className="input" type="email" value={teacherForm.email} onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })} />
              </Field>
              <Field label={tr('teachers.phone')}>
                <input className="input" value={teacherForm.phone} onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setTeacherOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {classOpen && (
        <Modal title={tr('classes.addClass')} onClose={() => setClassOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveClass() }}>
            <Field label={tr('classes.className')} error={classError}>
              <input className={`input ${classError ? 'input-error' : ''}`} value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} placeholder="4-C" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('classes.grade')}>
                <select className="input" value={classForm.grade} onChange={(e) => setClassForm({ ...classForm, grade: e.target.value })}>
                  {gradeNames.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
              <Field label={tr('classes.room')}>
                <input className="input" value={classForm.room} onChange={(e) => setClassForm({ ...classForm, room: e.target.value })} placeholder="Room 401" />
              </Field>
            </div>
            <Field label={tr('classes.teacher')}>
              <select className="input" value={classForm.teacherId} onChange={(e) => setClassForm({ ...classForm, teacherId: e.target.value })}>
                <option value="">{tr('common.all')}</option>
                {teachers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </Field>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setClassOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {gradeOpen && (
        <Modal title={tr('grades.addGrade')} onClose={() => setGradeOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveGrade() }}>
            <Field label={tr('grades.student')} error={gradeError}>
              <select className="input" value={gradeForm.studentId} onChange={(e) => setGradeForm({ ...gradeForm, studentId: e.target.value })}>
                <option value="">{tr('common.all')}</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('grades.subject')}>
                <select className="input" value={gradeForm.subject} onChange={(e) => setGradeForm({ ...gradeForm, subject: e.target.value })}>
                  {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label={tr('grades.score')}>
                <input className="input" type="number" min="0" max="100" step="1" value={gradeForm.score} onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setGradeOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {annOpen && (
        <Modal title={editingAnn ? tr('announcements.editAnnouncement') : tr('announcements.addAnnouncement')} onClose={() => setAnnOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveAnnouncement() }}>
            <Field label={tr('announcements.addAnnouncement')} error={annError}>
              <input className={`input ${annError ? 'input-error' : ''}`} value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} />
            </Field>
            <Field label={tr('announcements.body')}>
              <textarea className="input" rows={4} value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} />
            </Field>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setAnnOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <Modal title={tr('common.confirmDelete')} onClose={() => setDeleteTarget(null)}>
          <p className="text-sm font-normal text-neutral-500 mb-4">{tr('common.confirmDeleteBody')}</p>
          <div className="flex gap-4 justify-end">
            <button type="button" className="btn-ghost" onClick={() => setDeleteTarget(null)}>{tr('common.cancel')}</button>
            <button type="button" className="btn-danger" onClick={confirmDelete}>{tr('common.yesDelete')}</button>
          </div>
        </Modal>
      )}

      {toast && (
        <div className="fixed bottom-4 start-1/2 -translate-x-1/2 z-50 bg-[#181818] text-white text-sm font-medium px-4 py-2 rounded-full" role="status">{toast}</div>
      )}
    </div>
  )
}

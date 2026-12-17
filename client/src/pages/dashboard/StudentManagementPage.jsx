import { useEffect, useState } from 'react';
import {
  Users,
  Calendar,
  Bell,
  FileDown,
  ClipboardCheck,
  BookOpen,
  Shield
} from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { exportAcademicProgressPdf } from '../../utils/pdfExport.js';
import {
  Card,
  Button,
  Badge,
  SkeletonBlock,
  AlertBanner
} from '../../components/ui/Primitives.jsx';

export default function StudentManagementPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const isStaff = user?.role === 'faculty' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState('attendance');
  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState({ departments: [], courses: [], subjects: [] });
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminAnalytics, setAdminAnalytics] = useState(null);

  // Forms for Faculty/Admin
  const [attForm, setAttForm] = useState({
    studentId: '',
    subjectId: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'present'
  });
  const [marksForm, setMarksForm] = useState({
    studentId: '',
    subjectId: '',
    semester: 5,
    assessmentType: 'midterm',
    marksObtained: 40,
    maxMarks: 50
  });
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    subjectId: '',
    semester: 5,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  });
  const [submitTextMap, setSubmitTextMap] = useState({});

  const loadData = async (studentIdOverride) => {
    setLoading(true);
    try {
      const catRes = await apiRequest('/academics/catalog');
      setCatalog(catRes.data);

      let activeStudentId = studentIdOverride || selectedStudentId;
      if (isStaff) {
        const stuRes = await apiRequest('/academics/students');
        const list = stuRes.data.items || [];
        setStudents(list);
        if (!activeStudentId && list[0]) {
          activeStudentId = list[0]._id;
          setSelectedStudentId(activeStudentId);
        }
        setAttForm((f) => ({
          ...f,
          studentId: f.studentId || activeStudentId,
          subjectId: f.subjectId || catRes.data.subjects?.[0]?._id || ''
        }));
        setMarksForm((f) => ({
          ...f,
          studentId: f.studentId || activeStudentId,
          subjectId: f.subjectId || catRes.data.subjects?.[0]?._id || ''
        }));
        setAssignForm((f) => ({
          ...f,
          subjectId: f.subjectId || catRes.data.subjects?.[0]?._id || ''
        }));
      }

      const qs = isStaff && activeStudentId ? `?studentId=${activeStudentId}` : '';
      const [attRes, marksRes, assRes, calRes, notifRes] = await Promise.all([
        apiRequest(`/academics/attendance${qs}`),
        apiRequest(`/academics/marks${qs}`),
        apiRequest('/academics/assignments'),
        apiRequest('/academics/calendar'),
        apiRequest('/academics/notifications')
      ]);
      setAttendance(attRes.data || []);
      setMarks(marksRes.data || []);
      setAssignments(assRes.data || []);
      setCalendarEvents(calRes.data.calendarEvents || []);
      setNotifications(notifRes.data || []);

      if (isAdmin) {
        const [usersRes, anaRes] = await Promise.all([
          apiRequest('/admin/users'),
          apiRequest('/admin/analytics')
        ]);
        setAdminUsers(usersRes.data.items || []);
        setAdminAnalytics(anaRes.data);
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/academics/attendance', { method: 'POST', body: attForm });
      notify('Attendance recorded.', 'success');
      loadData(attForm.studentId);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleRecordMarks = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/academics/marks', { method: 'POST', body: marksForm });
      notify('Assessment marks saved.', 'success');
      loadData(marksForm.studentId);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/academics/assignments', { method: 'POST', body: assignForm });
      notify('Assignment published.', 'success');
      setAssignForm({ ...assignForm, title: '', description: '' });
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSubmitAssignment = async (assignmentId) => {
    try {
      await apiRequest(`/academics/assignments/${assignmentId}/submit`, {
        method: 'POST',
        body: { submissionText: submitTextMap[assignmentId] || 'Completed and submitted.' }
      });
      notify('Assignment submitted!', 'success');
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDownloadReport = async () => {
    try {
      const qs = isStaff && selectedStudentId ? `?studentId=${selectedStudentId}` : '';
      const res = await apiRequest(`/academics/progress-report${qs}`);
      exportAcademicProgressPdf(res.data);
      notify('Progress report PDF downloaded.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/academics/notifications/all/read', { method: 'PATCH' });
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    try {
      await apiRequest(`/admin/users/${targetUser._id}`, {
        method: 'PATCH',
        body: { isActive: !targetUser.isActive }
      });
      notify('User access updated.', 'success');
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const tabs = [
    { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
    { id: 'marks', label: 'Marks & Subjects', icon: BookOpen },
    { id: 'assignments', label: 'Assignments', icon: Users },
    { id: 'calendar', label: 'Academic Calendar', icon: Calendar },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin Governance', icon: Shield }] : [])
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Smart Student & Academic Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Attendance, examination records, assignments, academic calendar, and progress exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isStaff && students.length > 0 && (
            <select
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                loadData(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1631] text-sm"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.userId?.name} ({s.enrollmentNumber})
                </option>
              ))}
            </select>
          )}
          <Button variant="secondary" onClick={handleDownloadReport}>
            <FileDown className="w-4 h-4" /> Export Progress PDF
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                tab === t.id
                  ? 'gradient-primary text-white shadow-sm'
                  : 'bg-white dark:bg-[#0F1631] border border-slate-200 dark:border-indigo-500/20 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : (
        <>
          {tab === 'attendance' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {isStaff && (
                <Card className="p-6">
                  <h2 className="text-base font-bold mb-4">Mark Student Attendance</h2>
                  <form onSubmit={handleMarkAttendance} className="space-y-3">
                    <select
                      value={attForm.studentId}
                      onChange={(e) => setAttForm({ ...attForm, studentId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      {students.map((s) => (
                        <option key={s._id} value={s._id}>{s.userId?.name}</option>
                      ))}
                    </select>
                    <select
                      value={attForm.subjectId}
                      onChange={(e) => setAttForm({ ...attForm, subjectId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      {catalog.subjects.map((sub) => (
                        <option key={sub._id} value={sub._id}>{sub.code} — {sub.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={attForm.date}
                      onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    />
                    <select
                      value={attForm.status}
                      onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                      <option value="excused">Excused</option>
                    </select>
                    <Button type="submit" className="w-full">Save Attendance</Button>
                  </form>
                </Card>
              )}

              <Card className={`p-6 ${isStaff ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                <h2 className="text-base font-bold mb-4">Attendance Ledger ({attendance.length})</h2>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {attendance.map((a) => (
                    <div
                      key={a._id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800 text-sm"
                    >
                      <div>
                        <p className="font-semibold">
                          {a.subjectId?.code} {a.subjectId?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(a.date).toLocaleDateString()} • Sem {a.semester}
                        </p>
                      </div>
                      <Badge
                        variant={
                          a.status === 'present'
                            ? 'success'
                            : a.status === 'absent'
                            ? 'danger'
                            : 'warning'
                        }
                        className="capitalize"
                      >
                        {a.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {tab === 'marks' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {isStaff && (
                <Card className="p-6">
                  <h2 className="text-base font-bold mb-4">Record Examination Marks</h2>
                  <form onSubmit={handleRecordMarks} className="space-y-3">
                    <select
                      value={marksForm.studentId}
                      onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      {students.map((s) => (
                        <option key={s._id} value={s._id}>{s.userId?.name}</option>
                      ))}
                    </select>
                    <select
                      value={marksForm.subjectId}
                      onChange={(e) => setMarksForm({ ...marksForm, subjectId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      {catalog.subjects.map((sub) => (
                        <option key={sub._id} value={sub._id}>{sub.code} — {sub.name}</option>
                      ))}
                    </select>
                    <select
                      value={marksForm.assessmentType}
                      onChange={(e) => setMarksForm({ ...marksForm, assessmentType: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      <option value="internal">Internal</option>
                      <option value="midterm">Midterm</option>
                      <option value="final">Final</option>
                      <option value="practical">Practical</option>
                      <option value="quiz">Quiz</option>
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        value={marksForm.marksObtained}
                        onChange={(e) => setMarksForm({ ...marksForm, marksObtained: Number(e.target.value) })}
                        placeholder="Obtained"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        value={marksForm.maxMarks}
                        onChange={(e) => setMarksForm({ ...marksForm, maxMarks: Number(e.target.value) })}
                        placeholder="Max Marks"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                      />
                    </div>
                    <Button type="submit" className="w-full">Save Marks</Button>
                  </form>
                </Card>
              )}

              <Card className={`p-6 ${isStaff ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                <h2 className="text-base font-bold mb-4">Academic Examination Records</h2>
                <div className="space-y-2.5">
                  {marks.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold">
                          {m.subjectId?.code} — {m.subjectId?.name}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">
                          Sem {m.semester} • {m.assessmentType}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">
                          {m.marksObtained} / {m.maxMarks} ({m.percentage}%)
                        </p>
                        <Badge variant={m.percentage >= 75 ? 'success' : m.percentage >= 50 ? 'blue' : 'danger'}>
                          Grade {m.grade}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {tab === 'assignments' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {isStaff && (
                <Card className="p-6">
                  <h2 className="text-base font-bold mb-4">Assign Academic Task</h2>
                  <form onSubmit={handleCreateAssignment} className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Assignment Title"
                      value={assignForm.title}
                      onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="Task description & rubric"
                      value={assignForm.description}
                      onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    />
                    <select
                      value={assignForm.subjectId}
                      onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    >
                      {catalog.subjects.map((sub) => (
                        <option key={sub._id} value={sub._id}>{sub.code} — {sub.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={assignForm.dueDate}
                      onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                    />
                    <Button type="submit" className="w-full">Create Assignment</Button>
                  </form>
                </Card>
              )}

              <Card className={`p-6 ${isStaff ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                <h2 className="text-base font-bold mb-4">Assignments ({assignments.length})</h2>
                <div className="space-y-4">
                  {assignments.map((a) => (
                    <div
                      key={a._id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/80 dark:border-slate-800"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm">{a.title}</p>
                          <p className="text-xs text-slate-500">
                            {a.subjectId?.name} • Due {new Date(a.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                        {user?.role === 'student' ? (
                          <Badge variant={a.mySubmission ? 'success' : 'warning'}>
                            {a.mySubmission ? `${a.mySubmission.status}` : 'Pending'}
                          </Badge>
                        ) : (
                          <Badge variant="purple">{a.submissionsCount} submissions</Badge>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{a.description}</p>

                      {user?.role === 'student' && !a.mySubmission && (
                        <div className="mt-3 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder="Paste solution summary or GitHub link..."
                            value={submitTextMap[a._id] || ''}
                            onChange={(e) =>
                              setSubmitTextMap({ ...submitTextMap, [a._id]: e.target.value })
                            }
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1631] text-xs"
                          />
                          <Button size="sm" onClick={() => handleSubmitAssignment(a._id)}>
                            Submit Task
                          </Button>
                        </div>
                      )}
                      {user?.role === 'student' && a.mySubmission?.score !== undefined && (
                        <p className="mt-2 text-xs text-emerald-500 font-medium">
                          Score: {a.mySubmission.score}/{a.maxScore} — {a.mySubmission.feedback}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {tab === 'calendar' && (
            <Card className="p-6">
              <h2 className="text-base font-bold mb-4">Academic Calendar & Exam Schedule</h2>
              <div className="space-y-3">
                {calendarEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold">{ev.title}</p>
                      <p className="text-xs text-slate-500">{ev.meta}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={ev.eventType === 'exam' ? 'purple' : 'blue'}>
                        {ev.eventType === 'exam' ? 'Exam' : 'Deadline'}
                      </Badge>
                      <p className="text-xs text-slate-400 mt-1">
                        {new Date(ev.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'notifications' && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold">Notifications</h2>
                <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
                  Mark All Read
                </Button>
              </div>
              <div className="space-y-2.5">
                {notifications.length === 0 ? (
                  <AlertBanner type="info">You have no notifications yet.</AlertBanner>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-3.5 rounded-xl border ${
                        n.isRead
                          ? 'bg-slate-50/50 dark:bg-[#0B1126]/50 border-slate-200/60 dark:border-slate-800/60'
                          : 'bg-violet-500/10 border-violet-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{n.title}</p>
                        <span className="text-[11px] text-slate-400">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          )}

          {tab === 'admin' && isAdmin && (
            <div className="space-y-6">
              <Card className="p-6">
                <h2 className="text-base font-bold mb-4">User & Permission Management</h2>
                <div className="space-y-2.5">
                  {adminUsers.map((u) => (
                    <div
                      key={u._id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/80 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="purple" className="capitalize">{u.role}</Badge>
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleUserStatus(u)}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {adminAnalytics && (
                <Card className="p-6">
                  <h2 className="text-base font-bold mb-3">Institutional Department Breakdown</h2>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {adminAnalytics.departmentStats.map((d) => (
                      <div
                        key={d.departmentId}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/80 dark:border-slate-800"
                      >
                        <p className="font-bold text-sm">{d.name} ({d.code})</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {d.studentCount} Students • {d.courseCount} Courses • {d.subjectCount} Subjects
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

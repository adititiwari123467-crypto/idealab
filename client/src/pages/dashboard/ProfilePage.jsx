import { useState } from 'react';
import { UserCircle, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, Button, Badge, TagInput } from '../../components/ui/Primitives.jsx';

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const { notify } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    semester: profile?.semester || 1,
    cgpa: profile?.cgpa || 0,
    targetRole: profile?.targetRole || '',
    careerGoals: profile?.careerGoals || '',
    technicalSkills: profile?.technicalSkills || [],
    softSkills: profile?.softSkills || [],
    interests: profile?.interests || [],
    githubUrl: profile?.githubUrl || '',
    linkedinUrl: profile?.linkedinUrl || '',
    designation: profile?.designation || '',
    officeHours: profile?.officeHours || ''
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      notify('Profile updated successfully.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <UserCircle className="w-6 h-6 text-violet-500" /> My Profile
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your personal, academic, and career intelligence profile.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-lg font-bold">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <Badge variant="purple" className="capitalize">{user?.role}</Badge>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>
          </div>

          {user?.role === 'student' && (
            <>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    value={form.cgpa}
                    onChange={(e) => setForm({ ...form, cgpa: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Target Role</label>
                  <input
                    type="text"
                    value={form.targetRole}
                    onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                  />
                </div>
              </div>

              <TagInput
                label="Technical Skills"
                tags={form.technicalSkills}
                onChange={(technicalSkills) => setForm({ ...form, technicalSkills })}
              />
              <TagInput
                label="Interests"
                tags={form.interests}
                onChange={(interests) => setForm({ ...form, interests })}
              />
              <div>
                <label className="block text-xs font-medium mb-1">Career Goals</label>
                <textarea
                  rows={3}
                  value={form.careerGoals}
                  onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
            </>
          )}

          {user?.role === 'faculty' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Designation</label>
                <input
                  type="text"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Office Hours</label>
                <input
                  type="text"
                  value={form.officeHours}
                  onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
            </div>
          )}

          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" /> Save Profile
          </Button>
        </form>
      </Card>
    </div>
  );
}

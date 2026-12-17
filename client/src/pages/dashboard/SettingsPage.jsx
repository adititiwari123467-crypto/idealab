import { useState } from 'react';
import { Settings, Cpu, Lock, Palette } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, Button, Badge, AlertBanner } from '../../components/ui/Primitives.jsx';

export default function SettingsPage() {
  const { user, aiConfig, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();

  const [selectedModel, setSelectedModel] = useState(
    user?.preferredAiModel || aiConfig.defaultModel
  );
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingModel, setSavingModel] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveAiModel = async () => {
    setSavingModel(true);
    try {
      await updateProfile({ preferredAiModel: selectedModel, themePreference: theme });
      notify(`AI model preference updated to ${selectedModel}.`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingModel(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: passwords
      });
      setPasswords({ currentPassword: '', newPassword: '' });
      notify('Password changed successfully.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-violet-500" /> Platform Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure AI model preferences, appearance, and account security.
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Cpu className="w-4 h-4 text-violet-500" /> Google Gemini AI Model
          </h2>
          <Badge variant={aiConfig.configured ? 'success' : 'warning'}>
            {aiConfig.configured ? 'API Key Active on Backend' : 'API Key Not Configured'}
          </Badge>
        </div>

        {!aiConfig.configured && (
          <AlertBanner type="warning">
            Set <code>GEMINI_API_KEY</code> in your backend <code>.env</code> file to enable live
            AI generation across all modules.
          </AlertBanner>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm font-mono"
          >
            {aiConfig.allowedModels.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <Button onClick={handleSaveAiModel} loading={savingModel}>
            Save Model Preference
          </Button>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Palette className="w-4 h-4 text-blue-500" /> Theme Appearance
        </h2>
        <div className="flex gap-3">
          <Button
            variant={theme === 'dark' ? 'primary' : 'secondary'}
            onClick={() => setTheme('dark')}
          >
            Dark Navy Mode
          </Button>
          <Button
            variant={theme === 'light' ? 'primary' : 'secondary'}
            onClick={() => setTheme('light')}
          >
            Clean Light Mode
          </Button>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-500" /> Change Password
        </h2>
        <form onSubmit={handleChangePassword} className="space-y-3">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New Password (min 8 chars)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
          />
          <Button type="submit" loading={savingPass}>Update Password</Button>
        </form>
      </Card>
    </div>
  );
}

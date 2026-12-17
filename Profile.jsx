import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Save, Trash2, Shield } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { formatDateTime, getErrorMessage } from '../utils/formatters';

export default function Profile() {
  usePageMetadata('Profile', 'Manage your HairVision AI profile and data privacy settings.');
  const { user, updateProfile, deleteAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), profileImage: profileImage.trim() });
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'This will permanently delete your account, uploaded hair photographs, reports, and chat history. Continue?'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deleteAccount();
      showToast('Your account and data have been permanently deleted.', 'info');
      navigate('/', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete account.'), 'error');
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Profile & Privacy"
      subtitle="Manage your account details and data deletion controls."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                <User className="h-7 w-7" />
              </div>
            )}
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-purple-700">
                <Shield className="h-3 w-3" />
                {user?.role}
              </span>
            </div>
          </div>

          <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            Member since {formatDateTime(user?.createdAt)}
          </p>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-base font-semibold text-slate-900">Account Details</h2>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div>
                <label htmlFor="profile-img" className="block text-sm font-medium text-slate-700">
                  Profile image URL (optional)
                </label>
                <input
                  id="profile-img"
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6">
            <h2 className="text-base font-semibold text-red-900">Data &amp; Account Deletion</h2>
            <p className="mt-1 text-sm text-red-800">
              Permanently delete your HairVision AI account, all uploaded photographs, analysis
              reports, and AI chat history.
            </p>
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={deleting}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              <span>{deleting ? 'Deleting Account...' : 'Delete My Account & Data'}</span>
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

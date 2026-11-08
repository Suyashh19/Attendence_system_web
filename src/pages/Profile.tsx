import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, LogOut, Trash2, Briefcase, Share, PlusSquare, Settings, LifeBuoy, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { deleteAccount } from '../lib/auth';
import { getErrorMessage, SERVER_URL } from '../lib/api';
import { Button, Card, Input, SectionLabel } from '../components/ui';
import { Sheet } from '../components/Sheet';
import { confirmDialog, toast } from '../components/Dialog';
import { SettingsRow } from '../components/SettingsRow';

// Shown in the Help section as "Contact support"
const SUPPORT_EMAIL = 'spgroup177@gmail.com';

// Matches the mobile app version whose faculty screens this follows
const APP_VERSION = '1.2.3';

// Running from the Home Screen icon rather than a Safari tab
const isStandalone =
  (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches) ||
  (typeof navigator !== 'undefined' && (navigator as Navigator & { standalone?: boolean }).standalone === true);

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  // Deleting an account needs the account password
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleLogout = async () => {
    const ok = await confirmDialog({ title: 'Sign Out', message: 'Are you sure you want to sign out?', confirmLabel: 'Sign Out', destructive: true });
    if (!ok) return;
    logout();
    navigate('/login', { replace: true });
  };

  // Opens the password sheet: deleting needs the account password, not just a tap
  const openDelete = () => {
    setDeletePassword('');
    setDeleteOpen(true);
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!deletePassword) return toast('Enter your password to delete your account.', 'error');
    try {
      setDeleting(true);
      await deleteAccount(deletePassword);
      setDeleteOpen(false);
      logout();
      navigate('/login', { replace: true });
      toast('Your account has been deleted.');
    } catch (err) {
      toast(getErrorMessage(err, 'Could not delete the account.'), 'error');
    } finally {
      setDeleting(false);
      setDeletePassword('');
    }
  };

  return (
    <div>
      <header className="hero rounded-b-[32px] px-5 pb-16 flex flex-col items-center text-white" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 24px)' }}>
        <div className="w-[100px] h-[100px] rounded-full border-2 border-gold flex items-center justify-center mb-4">
          <div className="w-[86px] h-[86px] bg-white/15 rounded-full flex items-center justify-center text-4xl font-extrabold">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
        </div>
        <h1 className="text-2xl font-extrabold truncate max-w-full">{user?.name}</h1>
        <span className="bg-white/10 border border-white/15 px-3 h-7 rounded-full mt-2 flex items-center text-[11px] font-bold uppercase tracking-widest">
          <Briefcase size={12} className="mr-1.5" />
          Faculty account
        </span>
      </header>

      <div className="px-4 -mt-10">
        <Card className="overflow-hidden mb-6">
          <div className="p-4 flex items-center">
            <span className="w-11 h-11 rounded-2xl bg-light-primaryBg text-primary flex items-center justify-center mr-4 shrink-0">
              <Mail size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-light-muted text-[11px] font-bold tracking-widest mb-1">EMAIL ADDRESS</p>
              <p className="text-light-text font-semibold text-[15px] truncate">{user?.email}</p>
            </div>
          </div>
        </Card>

        {!isStandalone && (
          <Card className="p-4 mb-6">
            <p className="text-light-text font-bold text-[15px] mb-1">Add to your Home Screen</p>
            <p className="text-light-muted text-xs leading-[18px]">
              Open this page in Safari, tap <Share size={13} className="inline -mt-0.5 text-primary" /> Share, then{' '}
              <PlusSquare size={13} className="inline -mt-0.5 text-primary" /> Add to Home Screen. It then opens full screen like an app.
            </p>
          </Card>
        )}

        <SectionLabel className="mb-3 ml-1">ACCOUNT</SectionLabel>
        <Card className="overflow-hidden mb-6">
          <SettingsRow
            icon={Settings}
            title="Settings"
            subtitle="Password, semester months and preferences"
            onClick={() => navigate('/settings')}
            divider
          />
          <SettingsRow icon={LogOut} title="Sign Out" subtitle="You will need to sign in again" onClick={handleLogout} />
        </Card>

        <SectionLabel className="mb-3 ml-1">HELP</SectionLabel>
        <Card className="overflow-hidden mb-6">
          <SettingsRow
            icon={LifeBuoy}
            title="Contact support"
            subtitle="Email us if something is not working"
            onClick={() => {
              window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Attendance System help')}`;
            }}
            divider
          />
          <SettingsRow
            icon={ShieldCheck}
            title="Privacy policy"
            subtitle="How your data is used"
            onClick={() => window.open(`${SERVER_URL}/privacy`, '_blank', 'noopener')}
          />
        </Card>

        <p className="text-danger font-bold text-xs tracking-widest mb-3 ml-1">DANGER ZONE</p>
        <Card className="overflow-hidden border-danger/20">
          <SettingsRow icon={Trash2} title="Delete Account" subtitle="Permanently removes your data" tone="danger" onClick={openDelete} />
        </Card>

        <p className="text-center text-light-subtle text-xs font-medium mt-8">Attendance System · Web v{APP_VERSION}</p>
      </div>

      <Sheet
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Delete Account"
        subtitle="This permanently deletes your account, your subjects and their attendance records. It cannot be undone."
      >
        <form onSubmit={handleDeleteAccount}>
          <Input
            label="Enter your password to confirm"
            type="password"
            autoComplete="current-password"
            icon={Lock}
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
          />
          <div className="flex gap-3 mt-2">
            <Button title="Cancel" variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting} className="flex-1" />
            <Button title="Delete" type="submit" variant="danger" loading={deleting} disabled={!deletePassword} className="flex-1" />
          </div>
        </form>
      </Sheet>
    </div>
  );
}

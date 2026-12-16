import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Trash2, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { deleteAccount } from '../lib/auth';
import { getErrorMessage } from '../lib/api';
import { Button, Input } from './ui';
import { Sheet } from './Sheet';
import { SettingsRow } from './SettingsRow';
import { toast } from './Dialog';

/** Two-step Manage Account row inside Settings (keeps Delete Account tucked safely out of Profile). */
export function ManageAccountRow({ divider = false }: { divider?: boolean }) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'overview' | 'confirm'>('overview');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleOpen = () => {
    setStep('overview');
    setPassword('');
    setOpen(true);
  };

  const handleClose = () => {
    if (deleting) return;
    setOpen(false);
    setPassword('');
    setStep('overview');
  };

  const handleDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return toast('Enter your password to delete your account.', 'error');
    try {
      setDeleting(true);
      await deleteAccount(password);
      setOpen(false);
      logout();
      navigate('/login', { replace: true });
      toast('Your account has been deleted.');
    } catch (err) {
      toast(getErrorMessage(err, 'Could not delete the account.'), 'error');
    } finally {
      setDeleting(false);
      setPassword('');
    }
  };

  return (
    <>
      <SettingsRow
        icon={UserIcon}
        title="Manage Account"
        subtitle="Account ownership and data removal"
        onClick={handleOpen}
        divider={divider}
      />

      <Sheet
        open={open}
        onClose={handleClose}
        title={step === 'overview' ? 'Manage Account' : 'Delete Account'}
        subtitle={
          step === 'overview'
            ? 'Review your account details or permanently delete your data.'
            : 'This permanently deletes your account, your subjects and their attendance records. It cannot be undone.'
        }
      >
        {step === 'overview' ? (
          <div>
            <div className="bg-light rounded-2xl border border-light-border px-4 py-3 mb-4">
              <p className="text-light-muted text-[11px] font-bold tracking-widest mb-1">SIGNED IN AS</p>
              <p className="text-light-text font-bold text-[15px] truncate">{user?.name || 'Faculty'}</p>
              <p className="text-light-muted text-xs font-medium mt-0.5 truncate">{user?.email}</p>
            </div>
            <div className="rounded-2xl border border-danger/20 overflow-hidden">
              <SettingsRow
                icon={Trash2}
                title="Delete Account"
                subtitle="Permanently remove your profile and records"
                tone="danger"
                onClick={() => {
                  setPassword('');
                  setStep('confirm');
                }}
              />
            </div>
          </div>
        ) : (
          <form onSubmit={handleDelete}>
            <Input
              label="Enter your password to confirm"
              type="password"
              autoComplete="current-password"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="flex gap-3 mt-2">
              <Button title="Back" variant="outline" onClick={() => setStep('overview')} disabled={deleting} className="flex-1" />
              <Button title="Delete" type="submit" variant="danger" loading={deleting} disabled={!password} className="flex-1" />
            </div>
          </form>
        )}
      </Sheet>
    </>
  );
}

import { useState, type FormEvent } from 'react';
import { AlertCircle, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { requestPasswordChange, confirmPasswordChange, updateUserPassword } from '../lib/auth';
import { getErrorMessage } from '../lib/api';
import { maskEmail } from '../utils/maskEmail';
import { Sheet } from './Sheet';
import { Button, Input } from './ui';
import { SettingsRow } from './SettingsRow';
import { confirmDialog, toast } from './Dialog';

type Mode = 'password' | 'code';

const MIN_LENGTH = 6;

/**
 * "Update Password". It asks for the current password first. If that is forgotten or wrong,
 * the faculty can switch to a 6-digit code sent to their registered email instead.
 */
export function ChangePasswordRow({ divider = false }: { divider?: boolean }) {
  const user = useAuthStore((s) => s.user);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('password');
  const [currentPassword, setCurrentPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  // Set when the server refuses the current password (wrong, or too many wrong tries)
  const [refused, setRefused] = useState<string | null>(null);

  const reset = () => {
    setCurrentPassword('');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setRefused(null);
  };

  const show = () => {
    reset();
    setMode('password');
    setOpen(true);
  };

  const finish = (message?: string) => {
    setOpen(false);
    reset();
    toast(message || 'Password updated.');
  };

  // What is wrong with the new password, if anything
  const newPasswordProblem = (): string | null => {
    if (!newPassword || !confirmPassword) return 'Enter and confirm your new password.';
    if (newPassword.length < MIN_LENGTH) return `New password must be at least ${MIN_LENGTH} characters.`;
    if (newPassword !== confirmPassword) return 'New passwords do not match.';
    return null;
  };

  const saveWithCurrentPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) return toast('Enter your current password.', 'error');
    const problem = newPasswordProblem();
    if (problem) return toast(problem, 'error');
    if (currentPassword === newPassword) return toast('The new password must be different from your current one.', 'error');

    try {
      setSaving(true);
      setRefused(null);
      const res = await updateUserPassword({ currentPassword, newPassword });
      finish(res?.message);
    } catch (err) {
      const message = getErrorMessage(err, 'Please try again.');
      const status = (err as { response?: { status?: number } })?.response?.status;
      // A wrong current password, or a lock after too many wrong tries: offer the email code
      if (status === 429 || /current password/i.test(message)) setRefused(message);
      else toast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const askToSendCode = async () => {
    const ok = await confirmDialog({
      title: 'Use an email code instead?',
      message: `We will email a 6-digit code to ${maskEmail(user?.email)} to confirm it is you.`,
      confirmLabel: 'Send code',
    });
    if (ok) await sendCode(true);
  };

  const sendCode = async (switchToCode: boolean) => {
    try {
      setSending(true);
      await requestPasswordChange();
      setOtp('');
      if (switchToCode) {
        setCurrentPassword('');
        setRefused(null);
        setMode('code');
      } else {
        toast(`A new code is on its way to ${maskEmail(user?.email)}.`);
      }
    } catch (err) {
      toast(getErrorMessage(err, 'Could not send the code. Please try again.'), 'error');
    } finally {
      setSending(false);
    }
  };

  const saveWithCode = async (e: FormEvent) => {
    e.preventDefault();
    if (otp.trim().length !== 6) return toast('Enter the 6-digit code from your email.', 'error');
    const problem = newPasswordProblem();
    if (problem) return toast(problem, 'error');

    try {
      setSaving(true);
      const res = await confirmPasswordChange({ otp: otp.trim(), newPassword });
      finish(res?.message);
    } catch (err) {
      toast(getErrorMessage(err, 'Could not update the password.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const newPasswordFields = (
    <>
      <Input label="New Password" type="password" autoComplete="new-password" icon={KeyRound} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      <Input
        label="Confirm New Password"
        type="password"
        autoComplete="new-password"
        icon={ShieldCheck}
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        error={confirmPassword && newPassword !== confirmPassword ? 'Passwords do not match' : undefined}
      />
    </>
  );

  return (
    <>
      <SettingsRow icon={Lock} title="Update Password" subtitle="Change the password you sign in with" onClick={show} divider={divider} />

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Update Password"
        subtitle={
          mode === 'password'
            ? 'Enter your current password, then choose a new one.'
            : `Enter the code we emailed to ${maskEmail(user?.email)}, then choose a new password.`
        }
      >
        {mode === 'password' ? (
          <form onSubmit={saveWithCurrentPassword}>
            <Input
              label="Current Password"
              type="password"
              autoComplete="current-password"
              icon={Lock}
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (refused) setRefused(null);
              }}
            />

            {refused ? (
              <div className="bg-danger-bg rounded-2xl px-4 py-3 mb-4">
                <div className="flex items-start text-danger">
                  <AlertCircle size={16} className="mr-2 mt-0.5 shrink-0" />
                  <p className="text-[13px] font-semibold flex-1">{refused}</p>
                </div>
                <Button title="Email me a code instead" variant="outline" size="sm" icon={Mail} onClick={askToSendCode} loading={sending} className="mt-3 w-full" />
              </div>
            ) : (
              <button type="button" onClick={askToSendCode} disabled={sending} className="block ml-auto -mt-2 mb-4 text-primary font-semibold text-xs">
                {sending ? 'Sending...' : 'Forgot your current password?'}
              </button>
            )}

            {newPasswordFields}
            <Button title="Save Password" type="submit" loading={saving} className="mt-2 w-full" />
          </form>
        ) : (
          <form onSubmit={saveWithCode}>
            <Input
              label="6-digit code"
              placeholder="123456"
              icon={Mail}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            />
            <button type="button" onClick={() => sendCode(false)} disabled={sending} className="block ml-auto -mt-2 mb-4 text-primary font-semibold text-xs">
              {sending ? 'Sending...' : 'Resend code'}
            </button>

            {newPasswordFields}
            <Button title="Save Password" type="submit" loading={saving} className="mt-2 w-full" />
            <button type="button" onClick={() => setMode('password')} className="w-full mt-4 p-2 text-light-muted font-semibold">
              I remember my current password
            </button>
          </form>
        )}
      </Sheet>
    </>
  );
}

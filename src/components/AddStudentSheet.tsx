import { useEffect, useState, type FormEvent } from 'react';
import { User, CreditCard, Mail, Smartphone } from 'lucide-react';
import { Sheet } from './Sheet';
import { Button, Input } from './ui';
import { toast } from './Dialog';
import { addManualStudent } from '../lib/attendance';
import { getErrorMessage } from '../lib/api';

interface AddStudentSheetProps {
  open: boolean;
  subjectId: number;
  onClose: () => void;
  onSuccess: () => void;
}

/** Lets faculty manually enroll an iPhone student or someone without the Android app. */
export function AddStudentSheet({ open, subjectId, onClose, onSuccess }: AddStudentSheetProps) {
  const [name, setName] = useState('');
  const [prn, setPrn] = useState('');
  const [email, setEmail] = useState('');
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setPrn('');
      setEmail('');
      setPlatform('ios');
      setLoading(false);
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPrn = prn.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) return toast("Enter the student's full name.", 'error');
    if (!cleanPrn) return toast("Enter the student's PRN.", 'error');
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      return toast("Enter a valid student email address.", 'error');
    }

    try {
      setLoading(true);
      await addManualStudent(subjectId, {
        name: cleanName,
        prn: cleanPrn,
        email: cleanEmail,
        platform,
      });
      toast(`${cleanName} (${platform === 'ios' ? 'iOS' : 'Android'}) enrolled.`);
      onSuccess();
      onClose();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not add student. Please check the details.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={() => !loading && onClose()}
      title="Add Student Manually"
      subtitle="Manually enroll an iPhone student or student without the Android app."
    >
      <form onSubmit={handleSubmit} noValidate>
        <p className="text-light-text font-semibold mb-2 ml-1 text-[13px]">Student Device Platform</p>
        <div className="flex bg-light p-1 rounded-2xl mb-4 border border-light-border">
          <button
            type="button"
            onClick={() => setPlatform('ios')}
            className={`flex-1 flex items-center justify-center py-2.5 rounded-xl text-xs font-bold transition-colors ${
              platform === 'ios' ? 'bg-primary text-white' : 'text-light-muted'
            }`}
          >
            <Smartphone size={14} className="mr-1.5" />
            iOS (iPhone)
          </button>
          <button
            type="button"
            onClick={() => setPlatform('android')}
            className={`flex-1 flex items-center justify-center py-2.5 rounded-xl text-xs font-bold transition-colors ${
              platform === 'android' ? 'bg-primary text-white' : 'text-light-muted'
            }`}
          >
            <Smartphone size={14} className="mr-1.5" />
            Android
          </button>
        </div>

        <Input
          label="Full Name"
          placeholder="Student full name"
          icon={User}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label="PRN"
          placeholder="e.g. 2104012"
          icon={CreditCard}
          autoCapitalize="characters"
          value={prn}
          onChange={(e) => setPrn(e.target.value.toUpperCase())}
        />
        <Input
          label="Email Address"
          type="email"
          placeholder="student@university.edu"
          icon={Mail}
          autoCapitalize="none"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="flex gap-3 mt-3">
          <Button title="Cancel" variant="outline" onClick={onClose} disabled={loading} className="flex-1" />
          <Button title="Add Student" type="submit" loading={loading} className="flex-1" />
        </div>
      </form>
    </Sheet>
  );
}

import { toast, confirmDialog } from '../components/Dialog';
import type { Subject } from '../types';
import { shareMessage } from '../utils/subjectText';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.suyashpatil.attendance';

async function shareText(text: string, copiedToast: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
    } catch (err) {
      // Closing the share sheet rejects with AbortError: that is not a failure
      if ((err as DOMException)?.name !== 'AbortError') toast('Could not share. Please try again.', 'error');
    }
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    toast(copiedToast);
  } catch {
    toast('Could not share. Please try again.', 'error');
  }
}

/** Opens the phone's share sheet (WhatsApp, Messages, ...) with the join message for a subject. */
export async function shareSubjectCode(subject: Pick<Subject, 'name' | 'code' | 'type' | 'span'>): Promise<void> {
  await shareText(shareMessage(subject), 'Message copied. Paste it into WhatsApp or Messages.');
}

/** Opens the share sheet so faculty can recommend Attendance System to colleagues. */
export async function shareAppWithFaculty(): Promise<void> {
  const webUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const text =
    `Hello,\nTry Attendance System for fast, proxy-free class attendance in 10–15 seconds without paper roll calls.\n\n` +
    (webUrl ? `Faculty Web (iPhone/Browser): ${webUrl}\n` : '') +
    `Android App: ${PLAY_STORE_URL}`;
  await shareText(text, 'Invite message copied. Paste it to share with faculty.');
}

/** Confirms a subject was saved and offers to send its code to students straight away. */
export async function offerToShareSubject(subject: Subject, title = 'Subject created'): Promise<void> {
  const share = await confirmDialog({
    title,
    message: `${subject.name} is ready. Share the code ${subject.code} so your students can join.`,
    confirmLabel: 'Share code',
    cancelLabel: 'Done',
  });
  if (share) await shareSubjectCode(subject);
}

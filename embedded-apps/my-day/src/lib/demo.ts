// Sample data for ?demo=1 — fictional people and subjects, only to show the screen.
import type { Status, Summary } from './types';

export const demoStatus: Status = { configured: true, connected: true, msEmail: 'you@example.com', connectedAt: new Date().toISOString(), scopes: [], redirectUri: '' };

const at = (hoursFromNow: number) => new Date(Date.now() + hoursFromNow * 3600000).toISOString();
/** Today at hh:mm IST, as the backend sends it (local IST wall time, no zone). */
const today = (hh: number, mm = 0) => {
  const d = new Date(Date.now() + 5.5 * 3600000);
  return `${d.toISOString().slice(0, 10)}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00.0000000`;
};
const p = (name: string) => ({ name, email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.com` });

export function demoSummary(): Summary {
  return {
    connected: true, days: 2, generatedAt: new Date().toISOString(),
    mail: {
      items: {
        needsReply: [
          { id: 'm1', subject: 'Approval needed: Q3 freight rate revision', from: p('Ananya Sen'), received: at(-1.5), preview: 'Could you approve the revised rates before Friday? The transporters need confirmation to lock the contract.', link: 'https://outlook.office.com/mail/', importance: 'high', flagged: false, isRead: false, toMe: true, ccOnly: false, recipients: 2, why: 'Marked high importance' },
          { id: 'm2', subject: 'Material master for ZSTM — sales view', from: p('Rahul Ghosh'), received: at(-4), preview: 'Please confirm whether we can extend the sales view to plant 906 this week.', link: 'https://outlook.office.com/mail/', importance: 'normal', flagged: false, isRead: true, toMe: true, ccOnly: false, recipients: 1, why: 'Sent to you with a question or request' },
          { id: 'm3', subject: 'Budget deck for the leadership review', from: p('Priya Nair'), received: at(-20), preview: 'Attaching the draft. Your inputs on slide 6 would help.', link: 'https://outlook.office.com/mail/', importance: 'normal', flagged: true, isRead: true, toMe: true, ccOnly: false, recipients: 4, why: 'You flagged it' },
        ],
        fyi: [
          { id: 'f1', subject: 'Weekly dispatch summary', from: p('Logistics Desk'), received: at(-3), preview: 'Dispatches up 4% week on week.', link: 'https://outlook.office.com/mail/', importance: 'normal', flagged: false, isRead: false, toMe: false, ccOnly: true, recipients: 12 },
          { id: 'f2', subject: 'Minutes: vendor onboarding call', from: p('Sourav Das'), received: at(-9), preview: 'Sharing the minutes for reference.', link: 'https://outlook.office.com/mail/', importance: 'normal', flagged: false, isRead: true, toMe: true, ccOnly: false, recipients: 6 },
        ],
      },
    },
    calendar: {
      items: {
        meetings: [
          { id: 'e1', subject: 'Daily stand-up: SAP support', start: today(10), end: today(10, 30), isAllDay: false, organizer: p('Sudipto Roy'), location: 'Microsoft Teams', joinUrl: 'https://teams.microsoft.com/', link: 'https://outlook.office.com/calendar/', response: 'accepted', isOrganizer: false, isCancelled: false },
          { id: 'e2', subject: 'CCB monthly review', start: today(15), end: today(16), isAllDay: false, organizer: p('CCB Secretary'), location: 'Board room, 4th floor', joinUrl: '', link: 'https://outlook.office.com/calendar/', response: 'tentativelyAccepted', isOrganizer: false, isCancelled: false },
          { id: 'e3', subject: 'Order to Cash demo', start: today(17, 30), end: today(18, 15), isAllDay: false, organizer: p('You'), location: 'Microsoft Teams', joinUrl: 'https://teams.microsoft.com/', link: 'https://outlook.office.com/calendar/', response: 'organizer', isOrganizer: true, isCancelled: false },
        ],
        invites: [
          { id: 'i1', subject: 'Workshop: GST reporting changes', start: at(26), end: at(28), isAllDay: false, organizer: p('Finance Team'), location: 'Microsoft Teams', joinUrl: 'https://teams.microsoft.com/', link: 'https://outlook.office.com/calendar/', response: 'notResponded', isOrganizer: false, isCancelled: false },
        ],
      },
    },
    teams: {
      items: [
        { id: 't1', topic: 'Abinash Patra', chatType: 'oneOnOne', from: 'Abinash Patra', at: at(-0.6), preview: 'Sir, can I move the timesheet fix to production today?', unread: true, link: 'https://teams.microsoft.com/' },
        { id: 't2', topic: 'MDM go-live', chatType: 'group', from: 'Priyanka Saha', at: at(-2.2), preview: 'BOM screens are ready for UAT, please review when free.', unread: false, link: 'https://teams.microsoft.com/' },
      ],
    },
    emamiApps: {
      items: [
        { id: 'n1', app: 'dev-tracker', kind: 'action', title: 'CCB-2026-0018: ready for feasibility review', body: 'Vendor ageing report', link: '/apps/dev-tracker/ccb/requests/', at: at(-5) },
      ],
    },
  };
}

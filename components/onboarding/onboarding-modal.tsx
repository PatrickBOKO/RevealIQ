'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useOnboarding } from '@/contexts/onboarding-context';
import { cn } from '@/lib/utils';
import {
  X,
  ChevronRight,
  ChevronLeft,
  LayoutDashboard,
  Briefcase,
  Users,
  Building2,
  Bell,
  Upload,
  FolderKanban,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const STEPS = [
  {
    id: 'welcome',
    icon: TrendingUp,
    color: 'from-indigo-500 to-purple-600',
    title: 'Welcome to RevealIQ',
    subtitle: 'Your intelligent CRM platform',
    description:
      'RevealIQ helps you manage your entire sales pipeline — from first contact to closed deal. This quick tour will show you the key features so you can hit the ground running.',
    tips: [
      'Track deals, contacts & organizations in one place',
      'Get AI-powered insights on your pipeline health',
      'Automate follow-up reminders so nothing falls through the cracks',
    ],
  },
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    color: 'from-blue-500 to-indigo-600',
    title: 'Dashboard',
    subtitle: 'Your real-time command centre',
    description:
      'The Dashboard gives you an instant snapshot of your entire sales operation. Monitor pipeline value, win rates, revenue forecasts and overdue follow-ups at a glance.',
    tips: [
      'Pipeline Value — total value of all open deals',
      'Win Rate — percentage of deals you close successfully',
      'YTD Revenue — revenue already secured this year',
      'Follow-ups Needed — deals that need your attention today',
    ],
  },
  {
    id: 'pipeline',
    icon: Briefcase,
    color: 'from-violet-500 to-purple-600',
    title: 'Pipeline',
    subtitle: 'Manage every deal from lead to close',
    description:
      'The Pipeline is the heart of RevealIQ. Visualise your deals as Kanban cards or a filterable list, drag them between stages, and update values and probabilities in real time.',
    tips: [
      'Stages: Lead → Qualified → Proposal → Negotiation → Closed Won / Lost',
      'Set deal value and close probability for accurate revenue forecasting',
      'Log activities (calls, emails, meetings) directly on a deal',
      'Mark deals as Won or Lost to keep your metrics accurate',
    ],
  },
  {
    id: 'contacts',
    icon: Users,
    color: 'from-green-500 to-emerald-600',
    title: 'Contacts',
    subtitle: 'Keep your people organised',
    description:
      'Every person you deal with lives in Contacts. Link contacts to organisations and deals so you always have full context when you reach out.',
    tips: [
      'Store phone, WhatsApp, email and role information',
      'Link a contact to an organisation for account-level insight',
      'See every deal associated with a contact at a glance',
      'Track last-contacted date to prioritise outreach',
    ],
  },
  {
    id: 'organisations',
    icon: Building2,
    color: 'from-orange-500 to-amber-600',
    title: 'Organisations',
    subtitle: 'Account-level relationship management',
    description:
      'Organisations let you manage company-level relationships. Group contacts and deals under one account and track industry, size, and annual revenue for smarter targeting.',
    tips: [
      'Add industry, company size and annual revenue for segmentation',
      'All contacts and deals linked to an org are visible in one view',
      'Filter your pipeline by organisation to focus on key accounts',
    ],
  },
  {
    id: 'followups',
    icon: Bell,
    color: 'from-red-500 to-rose-600',
    title: 'Follow-ups',
    subtitle: 'Never miss a follow-up again',
    description:
      'RevealIQ automatically surfaces deals that need attention and lets you schedule follow-up reminders. Email and WhatsApp notifications keep you on top of every commitment.',
    tips: [
      'Deals with no contact in 7+ days appear in the Follow-ups list',
      'Schedule future reminders with a specific date and time',
      'Log a quick follow-up note right from the Dashboard',
      'Email notifications are sent before each scheduled reminder',
    ],
  },
  {
    id: 'workspaces',
    icon: FolderKanban,
    color: 'from-teal-500 to-cyan-600',
    title: 'Workspaces',
    subtitle: 'Collaborate with your team',
    description:
      'Workspaces let you separate data by team, region, or product line. Invite team members, assign roles, and keep different business units neatly isolated.',
    tips: [
      'Create multiple workspaces for different teams or territories',
      'Invite colleagues as Owner, Admin, Member, or Viewer',
      'Switch workspaces instantly from the sidebar selector',
      'Each workspace has its own deals, contacts and organisations',
    ],
  },
  {
    id: 'import',
    icon: Upload,
    color: 'from-pink-500 to-fuchsia-600',
    title: 'Import',
    subtitle: 'Bring your existing data in fast',
    description:
      'Already have contacts or deals in a spreadsheet? Use the Import tool to upload a CSV and map your columns to RevealIQ fields. Your data is live in seconds.',
    tips: [
      'Supports CSV files from Excel, Google Sheets, or any CRM export',
      'Map any column to a RevealIQ field with a simple dropdown',
      'Preview your data before committing the import',
      'Free plan supports up to 50 rows per import',
    ],
  },
  {
    id: 'finish',
    icon: CheckCircle2,
    color: 'from-emerald-500 to-green-600',
    title: "You're all set!",
    subtitle: 'Start closing deals with confidence',
    description:
      "You now know everything you need to get started. Head to the Pipeline to add your first deal, or import your existing contacts to hit the ground running.",
    tips: [
      'You can revisit this guide anytime via the Help button in the sidebar',
      'Check the Dashboard daily to stay on top of your pipeline',
      'Need help? Contact support at support@reveal-iq.h-networks.space',
    ],
  },
];

export default function OnboardingModal() {
  const { isOpen, closeOnboarding, markComplete } = useOnboarding();
  const { data: session } = useSession();
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;
  const progress = ((step + 1) / STEPS.length) * 100;

  const handleNext = () => {
    if (isLast) {
      markComplete();
      setStep(0);
    } else {
      setStep(s => s + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) setStep(s => s - 1);
  };

  const handleClose = () => {
    closeOnboarding();
    setStep(0);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        {/* Top gradient banner */}
        <div className={cn('h-2 w-full bg-gradient-to-r', current.color)} />

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
              Step {step + 1} of {STEPS.length}
            </span>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="mx-6 mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-500', current.color)}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Content */}
        <div className="px-6 pt-6 pb-4">
          {/* Icon + title */}
          <div className="flex items-start gap-5 mb-5">
            <div className={cn(
              'w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 shadow-lg',
              current.color
            )}>
              <Icon className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 leading-tight">{current.title}</h2>
              <p className="text-sm font-medium text-indigo-600 mt-0.5">{current.subtitle}</p>
            </div>
          </div>

          {/* Description */}
          <p className="text-gray-600 leading-relaxed mb-5">{current.description}</p>

          {/* Tips */}
          <div className="bg-gray-50 rounded-2xl p-4 space-y-2.5">
            {current.tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={cn(
                  'w-5 h-5 rounded-full bg-gradient-to-br flex items-center justify-center flex-shrink-0 mt-0.5',
                  current.color
                )}>
                  <span className="text-white text-[10px] font-bold">{i + 1}</span>
                </div>
                <span className="text-sm text-gray-700">{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-1.5 py-2">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={cn(
                'rounded-full transition-all duration-300',
                i === step
                  ? 'w-6 h-2 bg-indigo-600'
                  : i < step
                  ? 'w-2 h-2 bg-indigo-300'
                  : 'w-2 h-2 bg-gray-200'
              )}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 pb-6 pt-2 gap-3">
          <Button
            variant="ghost"
            onClick={handleClose}
            className="text-gray-500 text-sm"
          >
            Skip tour
          </Button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button variant="outline" size="sm" onClick={handlePrev}>
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
            )}
            <Button onClick={handleNext} className="gap-2">
              {isLast ? (
                <>
                  Get Started
                  <CheckCircle2 className="w-4 h-4" />
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

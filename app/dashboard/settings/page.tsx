'use client';

import React, { useState } from 'react';
import { User, ShieldCheck, Info } from 'lucide-react';
import { useDatabase } from '@/hooks/use-database';
import { ProfileForm } from '@/components/forms/profile-form';
import { PasswordForm } from '@/components/forms/password-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'profile', label: 'Profile & Preferences', icon: User },
  { id: 'security', label: 'Security & Password', icon: ShieldCheck },
] as const;

type SettingsTab = 'profile' | 'security';

export default function SettingsPage() {
  const { isDemo } = useDatabase();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Account Settings"
        description="Manage currency preferences, appearance, notifications, and security credentials."
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-stagger-2">
        <div
          role="tablist"
          aria-label="Settings sections"
          aria-orientation="vertical"
          className="flex flex-row md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0 border-b md:border-b-0 border-border md:col-span-1"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`settings-tab-${id}`}
              aria-selected={activeTab === id}
              aria-controls={`settings-panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-[background-color,color] duration-150 whitespace-nowrap cursor-pointer',
                activeTab === id
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
              )}
            >
              <Icon size={15} aria-hidden />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content Pane */}
        <div className="md:col-span-3 space-y-6">
          {/* Demo Mode Notice */}
          {isDemo && (
            <div
              role="status"
              className="p-3 rounded-lg border border-warning/25 bg-warning/5 text-xs flex items-start gap-2"
            >
              <Info size={14} className="text-warning shrink-0 mt-px" aria-hidden />
              <p className="text-muted-foreground">
                <span className="font-semibold text-warning">Demo mode active.</span>{' '}
                Settings updates are stored in your local browser storage session.
              </p>
            </div>
          )}

          {activeTab === 'profile' && (
            <Card
              role="tabpanel"
              id="settings-panel-profile"
              aria-labelledby="settings-tab-profile"
              className="shadow-xs animate-in fade-in-0 duration-150"
            >
              <CardHeader className="border-b border-border/60 pb-4 pt-4 px-5">
                <CardTitle className="text-base font-semibold">Profile & Preferences</CardTitle>
                <CardDescription className="text-xs">
                  Configure display name, base currency, interface theme, and alert thresholds.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <ProfileForm />
              </CardContent>
            </Card>
          )}

          {activeTab === 'security' && (
            <Card
              role="tabpanel"
              id="settings-panel-security"
              aria-labelledby="settings-tab-security"
              className="shadow-xs animate-in fade-in-0 duration-150"
            >
              <CardHeader className="border-b border-border/60 pb-4 pt-4 px-5">
                <CardTitle className="text-base font-semibold">Security Settings</CardTitle>
                <CardDescription className="text-xs">
                  Update your authentication password to protect your financial ledger.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <PasswordForm />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

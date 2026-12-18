import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { BrandLogo } from './BrandLogo';
import { APP_INFO } from '../lib/appInfo';

interface SuperAdminLoginPortalProps {
  initialTab?: 'super_admin' | 'admin';
  onBack?: () => void;
}

export const SuperAdminLoginPortal: React.FC<SuperAdminLoginPortalProps> = ({
  initialTab = 'super_admin',
  onBack,
}) => {
  const {
    verifyAdminPortalSession,
    closeAdminPortalLogin,
    preferredLanguage,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const [portalTab, setPortalTab] = useState<'super_admin' | 'admin'>(initialTab);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      closeAdminPortalLogin();
    }
  };

  const handleVerifyGoogleLogin = async (usePopup: boolean) => {
    setSubmitting(true);
    setErrorMessage(null);
    const res = await verifyAdminPortalSession(portalTab, usePopup);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMessage(res.error || 'Access Denied: Verification failed.');
    }
  };

  const isSuperAdminTab = portalTab === 'super_admin';

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F6FAF8] text-[#171D1C] dark:bg-[#101413] dark:text-[#DFE3E1]">
      {/* Subtle Top Bar */}
      <header className="relative z-10 border-b border-[#BDC9C6]/60 bg-white/80 backdrop-blur-md dark:border-[#3E4947]/70 dark:bg-[#181C1B]/85">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <p className="font-display text-sm font-bold tracking-tight text-[#005F56] dark:text-[#7DD6C9]">
                MY SMART SCHOOL
              </p>
              <p className="text-[11px] font-medium text-[#45645F] dark:text-[#889390]">
                {isNe ? 'सुरक्षित प्रशासन पोर्टल' : 'Secured Administrative Access'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-3 py-1.5 text-xs font-semibold text-[#171D1C] transition hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1] dark:hover:bg-[#262B2A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isNe ? 'स्कूल लॉगिनमा फर्कनुहोस्' : 'Back to School Login'}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="grid w-full gap-6 lg:grid-cols-12">
          {/* Left Security Briefing Panel */}
          <section className="mss-glass-card flex flex-col justify-between rounded-3xl border border-[#BDC9C6]/70 p-6 sm:p-8 lg:col-span-5 dark:border-[#3E4947]/80">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#005F56] dark:text-[#7DD6C9]">
                <ShieldCheck className="h-4 w-4" />
                <span>Zero-Trust Verification</span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#171D1C] sm:text-3xl dark:text-white">
                {isSuperAdminTab
                  ? isNe
                    ? 'Super Admin (App Owner) पोर्टल'
                    : 'Super Admin (App Owner) Portal'
                  : isNe
                    ? 'Admin पोर्टल'
                    : 'Authorized Admin Portal'}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-[#3E4947] dark:text-[#BDC9C6]">
                {isSuperAdminTab
                  ? isNe
                    ? 'केवल Verified App Owner Gmail र Server-Side Cryptographic Token प्रमाणित भएपछि मात्र Master Control खुल्छ। सामान्य Gmail हालेर पहुँच मिल्दैन।'
                    : 'Master control is restricted strictly to the single verified App Owner. Every login is cryptographically verified on the server via Google RS256 ID Tokens.'
                  : isNe
                    ? 'Super Admin द्वारा स्वीकृत (Approved) Active Admin ले मात्र तोकिएको अनुमति (Permissions) अनुसार Admin Portal प्रयोग गर्न सक्छन्।'
                    : 'Only active Admins explicitly approved by the App Owner can access this portal, strictly scoped to their assigned permissions.'}
              </p>

              <div className="mt-6 space-y-3 border-t border-[#BDC9C6]/60 pt-5 text-xs text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                  <span>Firebase Google Auth (`email_verified = true`) + Server RS256 Token Verification</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                  <span>Single Primary Super Admin Policy · Normal Admins cannot escalate roles</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#844229] dark:text-[#FFB59C]" />
                  <span>Rate Limiting, Temporary Lockout & Immutable Security Audit Logging active</span>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-[#BDC9C6]/50 pt-4 text-[11px] text-[#6E7977] dark:border-[#3E4947] dark:text-[#889390]">
              {APP_INFO.appName} · Security Architecture v{APP_INFO.version}
            </div>
          </section>

          {/* Right Login Portal Card */}
          <section className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-6 sm:p-8 lg:col-span-7 dark:border-[#3E4947]/80">
            {/* Separate Portal Selector: Super Admin vs Normal Admin */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#EBEFED] p-1.5 dark:bg-[#1C201F]">
              <button
                type="button"
                onClick={() => {
                  setPortalTab('super_admin');
                  setErrorMessage(null);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                  isSuperAdminTab
                    ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:text-white'
                }`}
              >
                <Shield className="h-4 w-4 shrink-0" />
                <span>Super Admin (Owner)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalTab('admin');
                  setErrorMessage(null);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                  !isSuperAdminTab
                    ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:text-white'
                }`}
              >
                <UserCog className="h-4 w-4 shrink-0" />
                <span>Admin Portal</span>
              </button>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-lg font-bold text-[#171D1C] dark:text-white">
                {isSuperAdminTab
                  ? isNe
                    ? 'App Owner Google प्रमाणीकरण'
                    : 'App Owner Google Authentication'
                  : isNe
                    ? 'स्वीकृत Admin Google प्रमाणीकरण'
                    : 'Approved Admin Google Authentication'}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#45645F] dark:text-[#889390]">
                {isSuperAdminTab
                  ? 'Sign in with the verified App Owner Gmail account. Unrecognized or unverified Google accounts are automatically rejected and logged.'
                  : 'Sign in with an Admin Gmail approved by the Super Admin. Pending, suspended, or blocked accounts cannot enter.'}
              </p>
            </div>

            {/* Primary Google Authentication Trigger (Never exposes any cached Gmail ID or name on screen) */}
            <div className="mt-6">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleVerifyGoogleLogin(true)}
                className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-2xl bg-[#005F56] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#004A43] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732] dark:hover:bg-[#65C4B6]"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
                <span>
                  {submitting
                    ? 'Verifying Google Token on Server...'
                    : isSuperAdminTab
                      ? 'Sign in with Verified Owner Gmail'
                      : 'Sign in with Approved Admin Gmail'}
                </span>
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-300/80 bg-rose-50/90 p-3.5 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <p className="font-bold">Verification Denied</p>
                  <p>{errorMessage}</p>
                  <p className="text-[11px] opacity-85">
                    All unauthorized administrative access attempts are recorded in the Security Audit Log.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#BDC9C6]/55 pt-5 text-xs text-[#45645F] sm:grid-cols-2 dark:border-[#3E4947] dark:text-[#889390]">
              <div>
                <p className="font-bold text-[#171D1C] dark:text-[#DFE3E1]">Server-Side Guard</p>
                <p className="mt-0.5">
                  No frontend-only email check. Every privileged request validates a live Google RS256 ID token.
                </p>
              </div>
              <div>
                <p className="font-bold text-[#171D1C] dark:text-[#DFE3E1]">Strict Role Boundary</p>
                <p className="mt-0.5">
                  Students and Parents remain strictly isolated to their own family data.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

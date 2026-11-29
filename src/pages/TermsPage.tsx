import React from 'react';
import { TERMS_CONTENT, TERMS_NOTICE } from '../components/TermsAgreementModal';
import { ClipboardList, Shield } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Page Header */}
      <div className="pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 mb-1.5">
          <ClipboardList className="w-5 h-5 text-sky-400" />
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Terms of Use &amp; User Agreement
          </h1>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Operational guidelines and usage notes for MCybTech CAL.
        </p>
      </div>

      {/* Terms Notice */}
      <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] text-xs leading-relaxed flex items-start gap-3 shadow-sm">
        <Shield className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-xs uppercase tracking-wider text-[var(--text-primary)]">
            Terms of Use &amp; Operating Guidelines
          </p>
          <p className="text-[var(--text-secondary)] leading-relaxed font-normal">
            {TERMS_NOTICE}
          </p>
        </div>
      </div>

      {/* Terms Content List */}
      <div className="space-y-3">
        {TERMS_CONTENT.map((item, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] space-y-1.5 transition-colors"
          >
            <h3 className="font-bold text-xs text-[var(--text-primary)] tracking-wide">
              {item.title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-normal">
              {item.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

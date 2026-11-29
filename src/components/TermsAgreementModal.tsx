import React, { useState, useRef, useEffect } from 'react';
import MCybTechLogo from './MCybTechLogo';

interface Props {
  onAccept: () => void;
  isModal?: boolean;
  onClose?: () => void;
}

export const TERMS_NOTICE = `Operational Guidelines:
This document outlines software operational boundaries, educational scope, user responsibilities, and local data handling for MCybTech CAL.`;

export const TERMS_CONTENT = [
  {
    title: '1. Purpose',
    body: 'MCybTech CAL (Cybersecurity Assessment Ledger) Application is an offline desktop application designed to record assessment and lab work step by step — including commands run, utilities used, observed output, and technical notes.',
  },
  {
    title: '2. Passive Documentation Only (No Automated Attacks)',
    body: 'The Application is strictly a passive, manual recording notebook. It does not perform automated network scanning, vulnerability probing, or exploit execution. It does not interact with, attack, or send packets to external computer systems or networks.',
  },
  {
    title: '3. Authorized Documentation & Compliance',
    body: 'Only use this Application to record work performed on systems where explicit authorization and permission has been granted. This includes personal lab machines, authorized training platforms, and environments with formal written approval. You agree to use this software in compliance with all applicable cybersecurity, data privacy, and computer crime laws. Do not use this Application in connection with unauthorized access or unlawful activities.',
  },
  {
    title: '4. Educational Purpose, Sensitive Data, and User Responsibility',
    body: 'The Application is an educational and professional documentation aid for recording authorized training, lab exercises, and cybersecurity practice. Do not enter real-world sensitive personal data, financial details, live production credentials, or confidential third-party secrets. Always use sanitized, simulated, or lab-specific data. You are solely responsible for all text, commands, images, notes, and files recorded, stored, or exported. MCybTech assumes no liability for any information entered.',
  },
  {
    title: '5. Nature of Generated Reports (Informal Practice Summaries)',
    body: 'Reports generated and exported by the Application are informal assessment summaries based solely on the raw notes, steps, and commands entered by the user. These exported documents do not constitute certified penetration test reports or official compliance audits. MCybTech does not verify or guarantee the technical accuracy or completeness of generated reports. Exported files remain the user\'s responsibility.',
  },
  {
    title: '6. Desktop Operation & Local Data Storage',
    body: 'The Application is designed for standalone desktop operation. All records, configurations, and notes are stored locally on your device.',
  },
  {
    title: '7. Password Protection & Local Access',
    body: 'A local user ID and password are configured during initial setup to control local access. Because the Application runs locally without external servers, no online password recovery exists. Maintain access to your credentials.',
  },
  {
    title: '8. Login Protection, Lockout Ladder, and Emergency Reset',
    body: 'Multiple consecutive incorrect password attempts will activate progressive temporary lockout periods. An emergency reset option is provided during an active lockout to allow resetting the database and starting fresh if credentials are lost.',
  },
  {
    title: '9. User Backups and Data Ownership',
    body: 'Full data backups can be exported and imported from Settings > Data & Backups. Regular backups to a secure local location or external drive are recommended.',
  },
  {
    title: '10. Record Accuracy and Non-Alteration',
    body: 'The Application records user input directly without automated alteration, verification, or correction. Users should verify that recorded commands and notes are accurate prior to report generation.',
  },
  {
    title: '11. Custom Tool Library and User-Defined Commands',
    body: 'Custom tools and command templates added to the library serve as personal reference entries. MCybTech assumes no responsibility for third-party tools, syntax, or commands entered by the user.',
  },
  {
    title: '12. Software Disclaimer & Limitation of Liability',
    body: 'The Application is provided by MCybTech "as-is" without warranty of any kind, whether express or implied. MCybTech assumes no liability for damages or losses arising from the use of the Application.',
  },
  {
    title: '13. Local Physical Device Security',
    body: 'Users are responsible for maintaining device-level physical and operating system security, including operating system access controls and screen locking.',
  },
  {
    title: '14. Developer Non-Access',
    body: 'MCybTech does not have access to your device, cannot view stored records, and does not collect or share user data. All stored records remain strictly on your local machine.',
  },
];

export default function TermsAgreementModal({ onAccept, isModal = false, onClose }: Props) {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const isAtBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 25;
    if (isAtBottom && !hasScrolledToBottom) {
      setHasScrolledToBottom(true);
    }
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el && el.scrollHeight <= el.clientHeight) {
      setHasScrolledToBottom(true);
    }
  }, []);

  return (
    <div
      className={
        isModal
          ? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          : "min-h-screen w-full flex items-center justify-center p-4 sm:p-6 relative select-none bg-slate-900"
      }
    >
      <div className="w-full max-w-3xl bg-white border border-slate-300 rounded-xl shadow-2xl flex flex-col max-h-[90vh] relative z-10 overflow-hidden text-slate-900">
        
        {/* Document Header */}
        <div className="bg-slate-100 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MCybTechLogo size={36} variant="full" forceTheme="light" />
          </div>
          <div className="text-right">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">Terms of Use &amp; User Agreement</h2>
            <span className="text-[11px] font-mono text-slate-500">MCybTech CAL v1.0.0</span>
          </div>
          {isModal && onClose && (
            <button
              onClick={onClose}
              className="ml-4 p-1 rounded text-slate-500 hover:text-slate-800 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        {/* Scrollable Document Text */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-7 py-6 space-y-4 text-xs text-slate-800 leading-relaxed bg-white"
        >
          {/* Top Legal Notice */}
          <div className="p-3.5 bg-slate-50 border border-slate-300 rounded text-[11px] text-slate-800 leading-relaxed font-semibold">
            {TERMS_NOTICE}
          </div>

          {TERMS_CONTENT.map((item, idx) => (
            <div key={idx} className="space-y-1 pt-1">
              <h3 className="font-bold text-slate-900 text-xs">{item.title}</h3>
              <p className="text-slate-700 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        {/* Action Footer */}
        {!isModal && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 space-y-3">
            <label className={`flex items-start gap-2.5 cursor-pointer text-xs select-none ${hasScrolledToBottom ? 'text-slate-900 font-medium' : 'text-slate-400 opacity-60 pointer-events-none'}`}>
              <input
                type="checkbox"
                checked={agreed}
                disabled={!hasScrolledToBottom}
                onChange={e => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-slate-400 text-slate-900 focus:ring-slate-800"
              />
              <span>
                I have read, understood, and agree to the <strong>Terms of Use &amp; User Agreement</strong>.
              </span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!agreed}
                onClick={onAccept}
                className={`flex-1 py-2.5 rounded-lg font-bold text-xs tracking-wide transition-all ${
                  agreed
                    ? 'bg-slate-900 hover:bg-black text-white shadow-md cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                Accept &amp; Continue
              </button>
              <button
                type="button"
                onClick={() => window.close()}
                className="px-4 py-2.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 hover:border-slate-400 transition-colors"
              >
                Exit Application
              </button>
            </div>
          </div>
        )}

        {isModal && onClose && (
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-black transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* Bottom-right watermark */}
      {!isModal && (
        <div className="fixed bottom-5 right-6 opacity-30 pointer-events-none select-none z-20">
          <MCybTechLogo size={24} variant="full" forceTheme="dark" />
        </div>
      )}
    </div>
  );
}

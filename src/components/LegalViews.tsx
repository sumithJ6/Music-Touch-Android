import React from 'react';
import { ArrowLeft, Lock, FileText } from 'lucide-react';

export function PrivacyPolicyView() {
  return (
    <div className="min-h-screen bg-[var(--surface-base)] text-[var(--text-primary)] px-4 py-12 md:py-20 flex flex-col items-center">
      <div className="w-full max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <a href="/" className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition">
          <ArrowLeft className="w-4 h-4" /> Back
        </a>
        <h1 className="text-3xl font-black text-[var(--text-primary)] flex items-center gap-3">
          <Lock className="w-8 h-8 text-[var(--accent)]" />
          Privacy Policy
        </h1>
        <div className="space-y-4 text-[var(--text-secondary)] leading-relaxed">
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">1. Data Collection & Usage</h3>
          <p>We value your privacy. We collect only the information necessary to provide you with the application's core functionality, such as your username, PIN, and usage data (e.g., listening history, downloaded tracks, and playlists).</p>
          
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">2. Data Storage</h3>
          <p>Your data is primarily stored locally on your device using IndexedDB and LocalStorage. When using the "Private Server" feature, data is synchronized securely with your configured remote database.</p>
          
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">3. Third-Party Services</h3>
          <p>We interact with the YouTube Music API to fetch public music metadata, search results, and stream audio. We do not transmit your personal listening history to third-party ad networks.</p>
          
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">4. AI Features</h3>
          <p>If you enable AI features (e.g., AI Playlist Generation or Semantic Search), snippets of your recent history or playlist context may be sent to the Gemini API strictly for generating recommendations. This data is not used to train global models.</p>
        </div>
      </div>
    </div>
  );
}

export function TermsView() {
  return (
    <div className="min-h-screen bg-[var(--surface-base)] text-[var(--text-primary)] px-4 py-12 md:py-20 flex flex-col items-center">
      <div className="w-full max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <a href="/" className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition">
          <ArrowLeft className="w-4 h-4" /> Back
        </a>
        <h1 className="text-3xl font-black text-[var(--text-primary)] flex items-center gap-3">
          <FileText className="w-8 h-8 text-[var(--accent)]" />
          Terms and Conditions
        </h1>
        <div className="space-y-4 text-[var(--text-secondary)] leading-relaxed">
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">1. Acceptance of Terms</h3>
          <p>By accessing or using this application, you agree to be bound by these Terms and Conditions. If you disagree with any part of the terms, you may not access the service.</p>
          
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">2. Use of Service</h3>
          <p>You agree to use this application only for your personal, non-commercial entertainment. You must not misuse the service, interfere with its normal operation, or attempt to access it using a method other than the interface and instructions that we provide.</p>
          
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">3. Content and Copyright</h3>
          <p>The audio and video content streamed through this application is provided by YouTube. We do not claim ownership of any music, video, or album art. All copyrights belong to their respective owners.</p>
          
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-6">4. Disclaimer of Warranties</h3>
          <p>The service is provided on an "as is" and "as available" basis. We make no warranties, expressed or implied, and hereby disclaim all other warranties, including without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property.</p>
        </div>
      </div>
    </div>
  );
}

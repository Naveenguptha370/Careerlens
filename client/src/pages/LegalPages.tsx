import { Card, PageHeader } from '@/components/ui';

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <PageHeader title="Privacy Policy" description="How CareerLens handles your resumes, applications, and personal data." />
      <Card className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <p><strong>Data Storage:</strong> All user records are persisted in SQLite via Prisma ORM. Uploaded resumes are stored privately outside publicly served directories.</p>
        <p><strong>Data Isolation:</strong> Every API endpoint enforces strict authentication and user ownership checks so users can only access their own records.</p>
        <p><strong>AI Processing:</strong> When OpenAI integration is enabled, untrusted document text is transmitted securely through the backend only. No API keys are ever exposed in client code.</p>
        <p><strong>Your Rights:</strong> You may export your personal data as JSON or permanently delete your account and resumes at any time from Settings.</p>
      </Card>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <PageHeader title="Terms and Conditions" description="Usage terms for the CareerLens SaaS platform." />
      <Card className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <p><strong>Informational Estimates Only:</strong> Resume quality scores, job match compatibility scores, and interview feedback are platform-generated estimates for preparation. They are not actual employer ATS scores and do not guarantee interviews or job offers.</p>
        <p><strong>User Responsibility:</strong> Users must review and approve all AI-suggested edits to ensure accuracy and must never submit fabricated qualifications.</p>
        <p><strong>Demo Plans:</strong> Pricing tiers displayed on the landing page are illustrative demo plans unless billing is explicitly configured.</p>
      </Card>
    </div>
  );
}

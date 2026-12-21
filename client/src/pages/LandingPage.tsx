import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Briefcase, CheckCircle2, FileText, GitCompare, MessageSquare, Shield, Sparkles, Target } from 'lucide-react';
import { Button, Card } from '@/components/ui';

const features = [
  { icon: FileText, title: 'Resume Management', desc: 'Upload PDF & DOCX versions, preview parsed sections, and keep a primary version ready.' },
  { icon: Sparkles, title: 'AI Resume Analyzer', desc: 'Platform-estimated quality scores, section breakdowns, weaknesses, and bullet improvements.' },
  { icon: GitCompare, title: 'Job Description Matcher', desc: 'Compare resumes against real JDs to reveal matched, partial, and missing keywords.' },
  { icon: Target, title: 'Skill Gap Tracker', desc: 'Identify recurring missing skills from job matches and turn them into learning goals.' },
  { icon: Briefcase, title: 'Kanban Application Tracker', desc: 'Manage applications across Wishlist, Applied, Interview, and Offer with full history.' },
  { icon: MessageSquare, title: 'Interview Preparation', desc: 'Generate role-specific technical, behavioral, and HR questions with practice feedback.' },
  { icon: BarChart3, title: 'Real Career Analytics', desc: 'Track monthly trends, conversion rates, and skill progress from real database records.' },
  { icon: Shield, title: 'Secure & Private', desc: 'JWT rotation, bcrypt hashing, strict ownership checks, and full account data export.' },
];

const faqs = [
  { q: 'Are resume quality scores real employer ATS scores?', a: 'No. CareerLens scores are transparent platform-generated estimates based on structure, clarity, and keyword signals — never an employer ATS score or hiring guarantee.' },
  { q: 'What happens if I do not configure an OpenAI API key?', a: 'The platform runs in an explicitly labeled deterministic Demo Mode so you can test every workflow locally without fake claims.' },
  { q: 'How is my data stored?', a: 'CareerLens persists all records in SQLite via Prisma ORM, with strict per-user isolation and downloadable JSON export.' },
];

export function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-20 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5" /> AI-Powered Job Application Intelligence
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
            Turn every application into a{' '}
            <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
              data-backed career move
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
            Upload resumes, analyze quality, match job descriptions, close skill gaps, track applications in Kanban or table views, and practice interviews in one premium workspace.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register">
              <Button size="lg">
                Start Free Workspace <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline">Sign in to Demo</Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Sample account: <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">demo@careerlens.local</code> / <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">DemoUser123!</code>
          </p>
        </div>
      </section>

      {/* Product Preview Cards */}
      <section className="mx-auto -mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-violet-200/70 bg-gradient-to-br from-white to-violet-50/40 dark:border-violet-900/50 dark:from-slate-900 dark:to-violet-950/20">
            <p className="text-xs font-semibold uppercase text-violet-600">Resume Estimate Preview</p>
            <p className="mt-2 text-4xl font-extrabold text-slate-900 dark:text-white">84<span className="text-lg text-slate-400">/100</span></p>
            <p className="mt-1 text-xs text-slate-500">Structure, keywords, readability & bullet impact.</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase text-indigo-600">Job Match Preview</p>
            <p className="mt-2 text-4xl font-extrabold text-slate-900 dark:text-white">78%</p>
            <p className="mt-1 text-xs text-slate-500">Matched skills vs. actionable missing keywords.</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase text-emerald-600">Analytics Preview</p>
            <p className="mt-2 text-4xl font-extrabold text-slate-900 dark:text-white">3.2x</p>
            <p className="mt-1 text-xs text-slate-500">Faster pipeline visibility from Wishlist to Offer.</p>
          </Card>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Everything your job search needs</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">Integrated intelligence backed by real persistent data.</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="hover:border-violet-300 dark:hover:border-violet-700 transition-colors">
                <div className="mb-3 inline-flex rounded-lg bg-violet-50 p-2.5 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-slate-50 py-20 dark:bg-slate-900/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-900 dark:text-white">How CareerLens works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              ['01', 'Upload & Parse', 'Drop a PDF or DOCX resume. CareerLens extracts skills, experience, projects, and education cleanly.'],
              ['02', 'Analyze & Match', 'Receive transparent quality feedback and compare directly against target job descriptions.'],
              ['03', 'Track & Prepare', 'Manage every application stage, close skill gaps with milestones, and practice mock interviews.'],
            ].map(([num, title, desc]) => (
              <Card key={num}>
                <span className="text-xs font-bold text-violet-600">STEP {num}</span>
                <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Designed for ambitious candidates</h2>
          <p className="mt-1 text-xs text-slate-400">Sample testimonials for product preview purposes</p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            ['"Seeing my missing skills side-by-side with the job description saved me hours of guesswork."', 'Sample User — CS Graduate'],
            ['"The Kanban tracker and timeline history made managing 20+ active applications effortless."', 'Sample User — Full-Stack Dev'],
            ['"Mock interview practice with structured feedback helped me tighten my behavioral stories."', 'Sample User — Product Engineer'],
          ].map(([quote, author]) => (
            <Card key={author}>
              <p className="text-sm text-slate-700 dark:text-slate-300">{quote}</p>
              <p className="mt-4 text-xs font-semibold text-slate-500">{author}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Demo Pricing */}
      <section id="pricing" className="bg-slate-50 py-20 dark:bg-slate-900/60">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Demo Plans</h2>
            <p className="mt-1 text-sm text-slate-500">Illustrative pricing plans — billing is not enabled in this edition.</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { name: 'Starter (Demo)', price: '$0', perks: ['Up to 3 resumes', 'Application Kanban tracker', 'Skill gap overview'] },
              { name: 'Pro (Demo)', price: '$19/mo', perks: ['Unlimited resumes & versions', 'AI analyzer & job matcher', 'Mock interview coaching'], featured: true },
              { name: 'Team (Demo)', price: '$49/mo', perks: ['Admin overview dashboard', 'Usage & token monitoring', 'Priority support workflows'] },
            ].map((plan) => (
              <Card key={plan.name} className={plan.featured ? 'border-violet-500 ring-2 ring-violet-500/20' : ''}>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{plan.name}</h3>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{plan.price}</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  {plan.perks.map((p) => (
                    <li key={p} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-violet-600" /> {p}</li>
                  ))}
                </ul>
                <Link to="/register" className="mt-6 block">
                  <Button variant={plan.featured ? 'primary' : 'outline'} className="w-full">Get Started</Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
        <div className="mt-10 space-y-4">
          {faqs.map((item) => (
            <Card key={item.q}>
              <h3 className="font-semibold text-slate-900 dark:text-white">{item.q}</h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

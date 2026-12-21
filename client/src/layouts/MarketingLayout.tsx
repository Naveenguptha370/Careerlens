import { Link, Outlet } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui';

export function MarketingLayout() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-bold">
              C
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">CareerLens</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="/#features" className="hover:text-violet-600">Features</a>
            <a href="/#how-it-works" className="hover:text-violet-600">How It Works</a>
            <a href="/#pricing" className="hover:text-violet-600">Pricing</a>
            <a href="/#faq" className="hover:text-violet-600">FAQ</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              aria-label="Toggle color theme"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login">
              <Button variant="ghost" size="sm">Log in</Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} CareerLens. Built with React, TypeScript, Express, SQLite & Prisma.
          </p>
          <div className="flex gap-6 text-sm text-slate-500 dark:text-slate-400">
            <Link to="/privacy" className="hover:text-violet-600">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-violet-600">Terms & Conditions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

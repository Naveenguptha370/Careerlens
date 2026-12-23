import { useState } from 'react';
import { Button } from './ui';
import { copyTextToClipboard } from '@/utils/clipboard';

interface CopyableCodeBlockProps {
  label?: string;
  content: string;
}

/**
 * Display preformatted text with a one-click copy button.
 */
export function CopyableCodeBlock({ label, content }: CopyableCodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyTextToClipboard(content);
    setCopied(ok);
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label ?? 'Output'}</span>
        <Button size="sm" variant="ghost" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300">
        {content}
      </pre>
    </div>
  );
}

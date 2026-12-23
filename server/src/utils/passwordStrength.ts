export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'VERY_WEAK' | 'WEAK' | 'FAIR' | 'STRONG' | 'VERY_STRONG';
  isAcceptable: boolean;
  suggestions: string[];
}

/**
 * Evaluate password strength using length and character-class diversity.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const suggestions: string[] = [];
  if (password.length < 8) suggestions.push('Use at least 8 characters.');
  if (!/[a-z]/.test(password)) suggestions.push('Add lowercase letters.');
  if (!/[A-Z]/.test(password)) suggestions.push('Add uppercase letters.');
  if (!/\d/.test(password)) suggestions.push('Add at least one number.');
  if (!/[^A-Za-z0-9]/.test(password)) suggestions.push('Add a special character.');

  let raw = 0;
  if (password.length >= 8) raw += 1;
  if (password.length >= 12) raw += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) raw += 1;
  if (/\d/.test(password)) raw += 1;
  if (/[^A-Za-z0-9]/.test(password)) raw += 1;

  const score = Math.min(4, Math.max(0, raw - (password.length < 8 ? 1 : 0))) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<PasswordStrengthResult['score'], PasswordStrengthResult['label']> = {
    0: 'VERY_WEAK',
    1: 'WEAK',
    2: 'FAIR',
    3: 'STRONG',
    4: 'VERY_STRONG',
  };

  return {
    score,
    label: labels[score],
    isAcceptable: score >= 3 && password.length >= 8,
    suggestions,
  };
}

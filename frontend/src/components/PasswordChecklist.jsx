import { Check, Circle } from 'lucide-react';
import { getPasswordRuleStatus } from '../utils/validators';

export function PasswordChecklist({ password }) {
  const status = getPasswordRuleStatus(password);

  const rules = [
    { label: '8 to 16 characters', passed: status.minMaxLength },
    { label: 'At least one uppercase letter (A-Z)', passed: status.hasUppercase },
    { label: 'At least one special character (!@#$...)', passed: status.hasSpecial },
  ];

  return (
    <ul className="mt-2 space-y-1 rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2.5">
      {rules.map((rule) => (
        <li
          key={rule.label}
          className={`flex items-center gap-2 text-xs ${
            rule.passed ? 'font-medium text-emerald-700' : 'text-slate-500'
          }`}
        >
          {rule.passed ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          ) : (
            <Circle className="h-3 w-3 shrink-0 text-slate-400" />
          )}
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}

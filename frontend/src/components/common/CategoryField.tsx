import React, { useId, useMemo } from 'react';
import { Tag } from 'lucide-react';

export interface CategoryOption {
  value: string;
  label?: string;
}

interface CategoryFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | CategoryOption>;
  placeholder?: string;
  required?: boolean;
  theme?: 'dark' | 'light';
  accentClass?: string;
  helperText?: string;
  showChips?: boolean;
}

export const CategoryField: React.FC<CategoryFieldProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select preset or type custom...',
  required = false,
  theme = 'dark',
  accentClass = 'focus:border-[#0066FF]',
  helperText,
  showChips = true
}) => {
  const listId = useId();

  const normalized = useMemo(() => {
    const seen = new Set<string>();
    const list: CategoryOption[] = [];
    for (const opt of options) {
      const item: CategoryOption = typeof opt === 'string'
        ? { value: opt, label: opt }
        : opt;
      const val = (item.value || '').trim();
      if (!val) continue;
      const key = val.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ value: val, label: item.label || val });
    }
    return list;
  }, [options]);

  const inputStyle = theme === 'light'
    ? `w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none ${accentClass}`
    : `w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none ${accentClass}`;

  const labelStyle = theme === 'light'
    ? 'text-[11px] font-bold text-slate-700 block mb-1'
    : 'text-xs font-bold text-slate-300 block mb-1';

  return (
    <div className="space-y-1.5">
      <label className={labelStyle}>{label}</label>
      <div className="relative">
        <input
          type="text"
          list={listId}
          required={required}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputStyle}
        />
        <datalist id={listId}>
          {normalized.map(opt => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </datalist>
      </div>
      {showChips && normalized.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {normalized.slice(0, 8).map(opt => {
            const active = value.trim().toLowerCase() === opt.value.toLowerCase();
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                  active
                    ? 'bg-[#0066FF] text-white border-[#0066FF]'
                    : theme === 'light'
                    ? 'bg-slate-100 text-slate-600 border-slate-200 hover:border-[#0066FF]'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                <Tag className="w-2.5 h-2.5 opacity-70" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
      {helperText && (
        <p className="text-[10px] text-slate-400">{helperText}</p>
      )}
    </div>
  );
};

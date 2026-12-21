import { useId, type ReactNode } from 'react';

export type GlassTabOption<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  'aria-label'?: string;
};

export type GlassTabsProps<T extends string> = {
  options: readonly GlassTabOption<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  'aria-label': string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  highlightClassName?: string;
  className?: string;
};

const sizes = {
  sm: 'min-h-8 px-2.5 text-xs',
  md: 'min-h-9 px-3.5 text-[13px]',
  lg: 'min-h-10 px-4 text-sm',
};

export function GlassTabs<T extends string>({
  options,
  value,
  onValueChange,
  name,
  size = 'md',
  highlightClassName = 'bg-white dark:bg-white/12',
  className = '',
  'aria-label': label,
}: GlassTabsProps<T>) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={`workspace-tabs ${className}`}>
      {options.map((option) => (
        <label key={option.value} className="workspace-tab">
          <input
            className="sr-only peer"
            type="radio"
            name={name ?? id}
            value={option.value}
            aria-label={option['aria-label']}
            checked={value === option.value}
            onChange={() => onValueChange(option.value)}
          />
          <span className={`workspace-tab-label ${sizes[size]} ${value === option.value ? highlightClassName : ''}`}>
            {option.icon && <span aria-hidden="true">{option.icon}</span>}
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
}

export default GlassTabs;

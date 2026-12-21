interface BrandMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-4.5 w-4.5 rounded-[5px]',
  sm: 'h-6 w-6 rounded-[7px]',
  md: 'h-7 w-7 rounded-[8px]',
  lg: 'h-9 w-9 rounded-[10px]',
} as const;

export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center overflow-hidden bg-[#111214] dark:bg-[#F5F5F4] text-[#F8F8F6] dark:text-[#111214] shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[68%] w-[68%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 9V6.2C5 5.53726 5.53726 5 6.2 5H9M15 5H17.8C18.4627 5 19 5.53726 19 6.2V9M19 15V17.8C19 18.4627 18.4627 19 17.8 19H15M9 19H6.2C5.53726 19 5 18.4627 5 17.8V15"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="1.15" fill="#0284C7" />
      </svg>
    </span>
  );
}

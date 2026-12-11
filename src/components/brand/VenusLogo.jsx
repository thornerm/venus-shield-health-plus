import { cn } from '@/lib/utils';

export const VENUS_LOGO = 'https://media.base44.com/images/public/6ae115c8a5ad37d75ae8c33e/c7558a783_logo.png';

export function VenusMark({ className }) {
  return <img src={VENUS_LOGO} alt="Venus Shield + Health" className={cn('shrink-0 object-contain', className)} />;
}

export default function VenusLogo({ onDark = false, size = 'md', className }) {
  const compact = size === 'sm';
  return (
    <div className={cn('flex min-w-0 items-center', compact ? 'gap-2' : 'gap-3', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-[4px] bg-white',
          compact ? 'h-7 w-7 p-0.5' : 'h-10 w-10 p-1'
        )}
      >
        <VenusMark className="h-full w-full" />
      </div>
      <div className="min-w-0 leading-tight">
        <p className={cn('font-bold tracking-[0.02em]', compact ? 'text-[13px]' : 'text-[15px]', onDark ? 'text-white' : 'text-foreground')}>
          VENUS SHIELD
        </p>
        <p
          className={cn(
            'font-semibold uppercase',
            compact ? 'text-[8px] tracking-[0.16em]' : 'text-[9px] tracking-[0.18em]',
            onDark ? 'text-sidebar-primary' : 'text-primary'
          )}
        >
          + Health · by Venus AI Pros
        </p>
      </div>
    </div>
  );
}
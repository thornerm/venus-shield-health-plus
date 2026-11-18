import { cn } from '@/lib/utils';

export const VENUS_LOGO = 'https://media.base44.com/images/public/6ae115c8a5ad37d75ae8c33e/c7558a783_logo.png';

export function VenusMark({ className }) {
  return <img src={VENUS_LOGO} alt="Venus Shield + Health" className={cn('shrink-0 object-contain', className)} />;
}

export default function VenusLogo({ onDark = false, className }) {
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] bg-white p-1">
        <VenusMark className="h-full w-full" />
      </div>
      <div className="min-w-0 leading-tight">
        <p className={cn('text-[15px] font-bold tracking-[0.02em]', onDark ? 'text-white' : 'text-foreground')}>VENUS SHIELD</p>
        <p className={cn('text-[9px] font-semibold uppercase tracking-[0.18em]', onDark ? 'text-sidebar-primary' : 'text-primary')}>+ Health · by Venus AI Pros</p>
      </div>
    </div>
  );
}
import { cn } from '@/lib/utils'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'outline'
}

export function Badge({ className, variant = 'primary', ...props }: BadgeProps) {
  const variants = {
    primary: 'bg-primary text-primary-foreground',
    secondary: 'bg-secondary text-secondary-foreground',
    accent: 'bg-accent text-accent-foreground',
    outline: 'border border-primary text-primary',
  }

  return (
    <span
      className={cn(
        'inline-block px-3 py-1 rounded-full text-xs font-medium font-sans',
        variants[variant],
        className
      )}
      {...props}
    />
  )
}

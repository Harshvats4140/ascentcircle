import { cn } from '@/lib/utils'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-background border border-border rounded-lg p-6 shadow-sm',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: CardProps) {
  return <div className={cn('pb-4 border-b border-border', className)} {...props} />
}

export function CardTitle({ className, ...props }: CardProps) {
  return (
    <h2 className={cn('text-2xl font-serif font-bold text-foreground', className)} {...props} />
  )
}

export function CardDescription({ className, ...props }: CardProps) {
  return (
    <p className={cn('text-muted-foreground text-sm mt-2', className)} {...props} />
  )
}

export function CardContent({ className, ...props }: CardProps) {
  return <div className={cn('pt-4', className)} {...props} />
}

export function CardFooter({ className, ...props }: CardProps) {
  return (
    <div className={cn('pt-4 border-t border-border flex gap-2 justify-end', className)} {...props} />
  )
}

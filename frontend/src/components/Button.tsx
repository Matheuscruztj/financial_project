import React from 'react'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary'
}

export default function Button({ variant = 'secondary', className = '', ...props }: Props) {
  const base = 'px-4 py-2 rounded transition-colors'
  const styles = variant === 'primary'
    ? 'bg-brand hover:bg-brand-dark text-white'
    : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
  return <button className={`${base} ${styles} ${className}`} {...props} />
}


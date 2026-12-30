import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'secondary' | 'danger' | 'text';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', fullWidth = false, disabled, children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-9 transition-colors duration-200 font-heading uppercase tracking-wider whitespace-nowrap outline-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]';

    const variants: Record<string, string> = {
      primary:
        'bg-gradient-to-br from-cyan-500 to-blue-700 border border-cyan-400/50 text-[#03111b] font-black shadow-[0_0_25px_rgba(82,216,255,0.17)] hover:shadow-[0_0_35px_rgba(82,216,255,0.25)]',
      ghost:
        'border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/10 hover:border-cyan-400',
      secondary:
        'border border-line-strong text-muted hover:border-cyan-400/50 hover:text-cyan-300',
      danger:
        'border border-red-500/50 text-red-400 hover:bg-red-500/10 hover:border-red-500',
      text: 'text-muted hover:text-cyan-300 underline-offset-4 hover:underline',
    };

    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs',
      md: 'h-10 px-4 text-xs',
      lg: 'h-12 px-6 text-sm',
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

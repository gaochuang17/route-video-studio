import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: ButtonVariant;
};

export function Button({
  children,
  className,
  variant = 'secondary',
  ...props
}: ButtonProps) {
  const variantClassName = variant === 'primary' ? styles.primary : styles.secondary;

  return (
    <button
      type="button"
      className={
        className ? `${variantClassName} ${className}` : variantClassName
      }
      {...props}
    >
      {children}
    </button>
  );
}


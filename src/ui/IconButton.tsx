import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './IconButton.module.css';

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  tone?: 'paper' | 'instrument';
};

export function IconButton({
  children,
  className,
  tone = 'paper',
  ...props
}: IconButtonProps) {
  const toneClassName = tone === 'instrument' ? styles.instrument : '';
  const composedClassName = [styles.iconButton, toneClassName, className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={composedClassName}
      {...props}
    >
      {children}
    </button>
  );
}


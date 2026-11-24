import type { ReactNode } from 'react';
import styles from './PanelSection.module.css';

type PanelSectionProps = {
  title: string;
  meta?: string;
  children: ReactNode;
};

export function PanelSection({ title, meta, children }: PanelSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {meta ? <span className={styles.meta}>{meta}</span> : null}
      </div>
      {children}
    </section>
  );
}

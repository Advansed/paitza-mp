import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, ShieldCheck, XCircle } from 'lucide-react';
import type { PaymentLevel } from '../feedFormat';
import styles from './DealSignal.module.css';

const LEVELS: PaymentLevel[] = ['full', 'partial', 'none'];

const COPY: Record<
  PaymentLevel,
  { tone: string; title: string; text: string; pill: string; Icon: typeof ShieldCheck }
> = {
  full: {
    tone: styles.green,
    title: 'signalGreen',
    text: 'signalGreenText',
    pill: 'signalGreenPill',
    Icon: ShieldCheck,
  },
  partial: {
    tone: styles.yellow,
    title: 'signalYellow',
    text: 'signalYellowText',
    pill: 'signalYellowPill',
    Icon: AlertCircle,
  },
  none: {
    tone: styles.red,
    title: 'signalRed',
    text: 'signalRedText',
    pill: 'signalRedPill',
    Icon: XCircle,
  },
};

type DealSignalProps = {
  level: PaymentLevel;
  layout?: 'board' | 'chip' | 'square';
  active?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  className?: string;
};

export const DealSignal: React.FC<DealSignalProps> = ({
  level,
  layout = 'board',
  active = false,
  dimmed = false,
  onClick,
  className,
}) => {
  const { t } = useTranslation('works');
  const item = COPY[level];
  const Icon = item.Icon;
  const classNames = [
    styles.signal,
    item.tone,
    layout === 'chip' ? styles.chip : layout === 'square' ? styles.square : styles.board,
    active ? styles.on : '',
    dimmed ? styles.dim : '',
    className || '',
  ]
    .filter(Boolean)
    .join(' ');

  const iconSize = layout === 'square' ? 22 : layout === 'chip' ? 18 : 22;
  const body = (
    <>
      <span className={styles.icon} aria-hidden>
        <Icon size={iconSize} strokeWidth={2.25} />
      </span>
      {layout === 'square' ? (
        <span className={styles.title}>{t(item.title)}</span>
      ) : (
        <span className={styles.copy}>
          <span className={styles.title}>{t(item.title)}</span>
          <span className={styles.text}>{t(item.text)}</span>
          {layout === 'board' && <span className={styles.pill}>{t(item.pill)}</span>}
        </span>
      )}
      {layout === 'chip' && <span className={styles.pill}>{t(item.pill)}</span>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className={classNames} onClick={onClick} aria-pressed={active}>
        {body}
      </button>
    );
  }

  return <div className={classNames}>{body}</div>;
};

type DealSignalFiltersProps = {
  value: PaymentLevel | null;
  onChange: (next: PaymentLevel | null) => void;
};

export const DealSignalFilters: React.FC<DealSignalFiltersProps> = ({ value, onChange }) => {
  const { t } = useTranslation('works');

  return (
    <div className={styles.row} role="group" aria-label={t('legend')}>
      {LEVELS.map((level) => (
        <DealSignal
          key={level}
          level={level}
          active={value === level}
          dimmed={value != null && value !== level}
          onClick={() => onChange(value === level ? null : level)}
        />
      ))}
    </div>
  );
};

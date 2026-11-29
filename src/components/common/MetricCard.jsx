export default function MetricCard({
  title,
  subtitle,
  value,
  icon: Icon,
  variant = 'forest', // 'forest' | 'saffron' | 'neutral' | 'danger'
  caption,
  onClick,
}) {
  const variantStyles = {
    forest: {
      card: 'bg-white border-[var(--color-border-subtle)] hover:border-emerald-300',
      iconBg: 'bg-[var(--color-forest-surface)] text-[var(--color-forest)]',
      valueText: 'text-[var(--color-forest)]',
    },
    saffron: {
      card: 'bg-white border-[var(--color-border-subtle)] hover:border-amber-300',
      iconBg: 'bg-[var(--color-saffron-surface)] text-[var(--color-saffron)]',
      valueText: 'text-[var(--color-saffron-dark)]',
    },
    danger: {
      card: 'bg-white border-[var(--color-border-subtle)] hover:border-rose-300',
      iconBg: 'bg-rose-50 text-rose-700',
      valueText: 'text-rose-700',
    },
    neutral: {
      card: 'bg-white border-[var(--color-border-subtle)] hover:border-stone-300',
      iconBg: 'bg-[var(--color-ivory-muted)] text-[var(--color-ink)]',
      valueText: 'text-[var(--color-ink)]',
    },
  };

  const style = variantStyles[variant] || variantStyles.forest;

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-4 md:p-5 border shadow-2xs transition-all ${
        style.card
      } ${onClick ? 'cursor-pointer active:scale-[0.99]' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[var(--color-ink-muted)] tracking-wide">
            {title}
          </p>
          {subtitle && (
            <p className="text-[11px] text-[var(--color-ink-subtle)] -mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
            <Icon className="w-5 h-5 stroke-[2]" />
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className={`text-2xl md:text-3xl font-bold tracking-tight ${style.valueText}`}>
          {value}
        </div>
        {caption && (
          <p className="mt-1 text-xs text-[var(--color-ink-muted)] font-medium">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}

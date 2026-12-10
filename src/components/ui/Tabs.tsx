import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: 'm' | 's';
  className?: string;
  /** id del panel controlado, para aria-controls. */
  panelId?: string;
}

/** Pestañas segmentadas con un indicador que se desliza hasta la activa. */
export function Tabs<T extends string>({ items, value, onChange, label, size = 'm', className = '', panelId }: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!list || !active) return;
    const measure = () => setIndicator({ x: active.offsetLeft, w: active.offsetWidth });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [value, items.length]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = items.findIndex((i) => i.value === value);
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % items.length;
    if (e.key === 'ArrowLeft') next = (idx - 1 + items.length) % items.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(items[next].value);
    requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus());
  };

  return (
    <div ref={listRef} className={`tabs tabs--${size} ${className}`} role="tablist" aria-label={label} onKeyDown={onKey}>
      {indicator && (
        <span className="tabs__indicator" aria-hidden="true" style={{ transform: `translateX(${indicator.x}px)`, width: indicator.w }} />
      )}
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            className="tabs__tab"
            onClick={() => onChange(item.value)}
          >
            {item.label}
            {item.count !== undefined && <span className="tabs__count">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

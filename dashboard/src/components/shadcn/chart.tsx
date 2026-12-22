import { createContext, useContext } from 'react';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui Chart, adapted: the series colours become `--color-<key>` CSS variables set through
 * the `style` prop (no `<style>` injection / dangerouslySetInnerHTML), so `var(--color-hours)` works
 * inside the recharts elements.
 */
export type ChartConfig = Record<string, { label: ReactNode; color: string }>;

const ChartContext = createContext<ChartConfig | null>(null);

export function useChart(): ChartConfig {
  const context = useContext(ChartContext);
  if (!context) throw new Error('useChart must be used within a <ChartContainer />');
  return context;
}

export function ChartContainer({
  config,
  className,
  children,
  style,
  ...props
}: Omit<ComponentProps<'div'>, 'children'> & {
  config: ChartConfig;
  children: ComponentProps<typeof ResponsiveContainer>['children'];
}): React.JSX.Element {
  const vars: Record<string, string> = {};
  for (const [key, item] of Object.entries(config)) vars[`--color-${key}`] = item.color;
  return (
    <ChartContext.Provider value={config}>
      <div
        data-slot="chart"
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-slate-600 dark:[&_.recharts-cartesian-axis-tick_text]:fill-slate-400 [&_.recharts-cartesian-grid_line]:stroke-slate-400/25 [&_.recharts-surface]:outline-hidden [&_.recharts-layer]:outline-hidden",
          className,
        )}
        style={{ ...vars, ...style } as CSSProperties}
        {...props}
      >
        <ResponsiveContainer>{children}</ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = Tooltip;

export interface ChartTooltipItem {
  readonly key: string;
  readonly value: string;
}

/** White rounded tooltip pill from the reference. */
export function ChartTooltipContent({ label, items }: { label: ReactNode; items: readonly ChartTooltipItem[] }): React.JSX.Element {
  const config = useChart();
  return (
    <div className="min-w-32 rounded-lg border border-white/80 bg-white/95 px-2.5 py-1.5 text-xs shadow-lg dark:border-white/10 dark:bg-slate-900/95">
      <p className="mb-1 font-medium text-slate-800 dark:text-slate-100">{label}</p>
      {items.map((item) => (
        <div key={item.key} className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full" style={{ background: config[item.key]?.color }} aria-hidden="true" />
          <span className="text-slate-600 dark:text-slate-400">{config[item.key]?.label}</span>
          <span className="ms-auto font-semibold text-slate-900 tabular-nums dark:text-white">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

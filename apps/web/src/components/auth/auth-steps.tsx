import { Check } from 'lucide-react';

import { cn } from '@sailent/ui';

/**
 * Where the visitor is in a short sequence: numbered dots joined by a line
 * that fills as they move on. The sign-in card's one mark (Email, then OTP).
 *
 * `current` is the zero-based step in progress; earlier steps show a check.
 * A list of the steps themselves, so a screen reader hears "step 1 of 2" and
 * which one is current; the connecting line is decoration inside the later
 * step's item, not an item of its own.
 */
export function AuthSteps({
  steps,
  current,
  label,
  className,
}: {
  steps: readonly string[];
  current: number;
  label: string;
  className?: string;
}) {
  return (
    <ol aria-label={label} className={cn('flex items-center gap-3', className)}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className={cn('flex items-center gap-3', index > 0 && 'flex-1')}
          >
            {index > 0 ? (
              <span
                aria-hidden="true"
                className="bg-border relative h-0.5 flex-1 overflow-hidden rounded-full"
              >
                <span
                  className={cn(
                    'bg-primary absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
                    // Half-way while the step before it is in hand; full once it is reached.
                    done || active ? 'w-full' : index === current + 1 ? 'w-1/2' : 'w-0',
                  )}
                />
              </span>
            ) : null}
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-full text-[0.8125rem] font-semibold tabular-nums transition-colors duration-300 motion-reduce:transition-none',
                  done || active
                    ? 'bg-primary text-primary-foreground'
                    : 'border-border-strong text-muted-foreground border-[1.5px]',
                )}
              >
                {done ? (
                  <Check aria-hidden="true" className="size-4" strokeWidth={2.5} />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  'text-sm font-semibold',
                  done || active ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {step}
                {done ? <span className="sr-only"> (done)</span> : null}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

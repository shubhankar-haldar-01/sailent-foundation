'use client';

import * as React from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check, Minus } from 'lucide-react';

import { cn } from '../lib/cn';

/**
 * A checkbox: 18px, a 1px light outline with slightly rounded corners, filled
 * with the brand colour and a bold white tick when checked (owner, 2026-12-02,
 * with a reference: "the box of tick is minimal and looking good i want same";
 * then, seen on a retina screen, the same again — a 1.5px outline drew three
 * device pixels thick there). The outline is the lightest grey that keeps the
 * 3:1 a control needs (`--control-border-soft`); it turns brand under the
 * pointer. The label is part of the target, so the whole row is clickable.
 */
export const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(function Checkbox({ className, ...props }, ref) {
  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(
        'border-control-border-soft bg-surface peer size-[1.125rem] shrink-0 rounded-[4px] border',
        'duration-(--duration-fast) hover:border-primary cursor-pointer transition-colors',
        'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
        'data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        {props.checked === 'indeterminate' ? (
          <Minus className="size-3" strokeWidth={3.5} aria-hidden="true" />
        ) : (
          <Check className="size-3" strokeWidth={3.5} aria-hidden="true" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
});

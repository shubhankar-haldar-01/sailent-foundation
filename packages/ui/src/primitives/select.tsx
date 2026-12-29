'use client';

import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

import { cn } from '../lib/cn';

/** Whether the menu is open, and a way to close it, for `SelectContent`. */
const SelectOpenContext = React.createContext<{ open: boolean; close: () => void } | null>(null);

/**
 * Radix's `Select` root, keeping its open state where `SelectContent` can
 * reach it (below). Controlled (`open`/`onOpenChange`) or not, as before.
 */
export function Select({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      setOwnOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const menu = React.useMemo(() => ({ open, close: () => setOpen(false) }), [open, setOpen]);

  return (
    <SelectOpenContext.Provider value={menu}>
      <SelectPrimitive.Root {...props} open={open} onOpenChange={setOpen} />
    </SelectOpenContext.Provider>
  );
}

export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & { hasError?: boolean }
>(function SelectTrigger({ className, hasError, children, ...props }, ref) {
  return (
    <SelectPrimitive.Trigger
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        'bg-surface text-body flex h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2',
        'data-[placeholder]:text-muted-foreground group',
        'duration-(--duration-fast) hover:border-foreground/40 transition-[border-color,box-shadow]',
        // The same states as Input (2026-12-02): a brand border and a soft
        // halo; an error keeps its red border and a red halo.
        'focus-visible:outline-none focus-visible:ring-4',
        'disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-70',
        hasError
          ? 'border-destructive hover:border-destructive focus-visible:ring-destructive/15'
          : 'border-input focus-visible:border-primary focus-visible:ring-primary/15 data-[state=open]:border-primary data-[state=open]:ring-primary/15 data-[state=open]:ring-4',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown
          className="duration-(--duration-base) size-4 opacity-60 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
});

export const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(function SelectContent(
  { className, children, position = 'popper', onPointerDownOutside, ...props },
  ref,
) {
  const menu = React.useContext(SelectOpenContext);
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      contentRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  /*
    ══════════════════════════════════════════════════════════════════════════
    A TAP OUTSIDE THE OPEN MENU CLOSES IT, AND DOES NOTHING ELSE (owner,
    2026-12-06: "fix this dropdown close is not working propely in mobile
    view").

    While the menu is open Radix makes the page ignore the pointer and closes
    the menu on the finger's first touch. That restored the page before the
    same tap's click arrived, so the click landed on whatever was under the
    finger: on the menu's own button it opened the menu again (it could not be
    closed by tapping it), and on a link it followed the link.

    On touch and pen the menu now closes on that click instead: the page still
    ignores the pointer when it arrives, so it reaches nothing, and it is
    swallowed besides. A mouse closes on press as before (a mouse's click never
    reaches the page). A touch that never becomes a click (a drag) leaves the
    menu open; the next touch is judged afresh.
    ══════════════════════════════════════════════════════════════════════════
  */
  const pendingClose = React.useRef<(() => void) | null>(null);
  const open = menu?.open ?? false;
  React.useEffect(() => {
    if (!open) pendingClose.current?.();
  }, [open]);
  React.useEffect(() => () => pendingClose.current?.(), []);

  function closeOnClick(doc: Document) {
    pendingClose.current?.();
    const stop = () => {
      doc.removeEventListener('click', onClick, true);
      doc.removeEventListener('pointerdown', stop, true);
      doc.removeEventListener('pointercancel', stop, true);
      pendingClose.current = null;
    };
    const onClick = (event: MouseEvent) => {
      stop();
      if (event.target instanceof Node && contentRef.current?.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      menu?.close();
    };
    doc.addEventListener('click', onClick, true);
    doc.addEventListener('pointerdown', stop, true);
    doc.addEventListener('pointercancel', stop, true);
    pendingClose.current = stop;
  }

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={setRefs}
        position={position}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event);
          const press = event.detail.originalEvent;
          if (event.defaultPrevented || !menu || press.pointerType === 'mouse') return;
          event.preventDefault();
          closeOnClick((press.target as Node | null)?.ownerDocument ?? document);
        }}
        className={cn(
          'border-border bg-surface relative z-50 max-h-96 min-w-32 overflow-hidden rounded-lg border shadow-md',
          'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          position === 'popper' &&
            'data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1',
          className,
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center">
          <ChevronUp className="size-4" aria-hidden="true" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport
          className={cn(
            'p-1',
            position === 'popper' && 'min-w-(--radix-select-trigger-width) w-full',
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center">
          <ChevronDown className="size-4" aria-hidden="true" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});

export const SelectLabel = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(function SelectLabel({ className, ...props }, ref) {
  return (
    <SelectPrimitive.Label
      ref={ref}
      className={cn('text-caption text-muted-foreground px-2 py-1.5 font-medium', className)}
      {...props}
    />
  );
});

export const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> & {
    /**
     * Where the selected tick sits. `start` (the default) suits plain text
     * options; `end` suits rich options that lead with an icon of their own,
     * where a tick on the left would crowd it.
     */
    indicatorSide?: 'start' | 'end';
  }
>(function SelectItem({ className, children, indicatorSide = 'start', ...props }, ref) {
  return (
    <SelectPrimitive.Item
      ref={ref}
      className={cn(
        'text-body-sm relative flex w-full cursor-default select-none items-center rounded-md py-2 outline-none',
        indicatorSide === 'start' ? 'pl-8 pr-2' : 'pl-2 pr-8',
        'focus:bg-muted data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'absolute flex size-4 items-center justify-center',
          indicatorSide === 'start' ? 'left-2' : 'right-2',
        )}
      >
        <SelectPrimitive.ItemIndicator>
          <Check className="size-4" aria-hidden="true" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
});

export const SelectSeparator = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(function SelectSeparator({ className, ...props }, ref) {
  return (
    <SelectPrimitive.Separator
      ref={ref}
      className={cn('bg-border -mx-1 my-1 h-px', className)}
      {...props}
    />
  );
});

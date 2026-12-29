import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { CampaignStatusMenu } from '../campaign-status-menu';

/*
  CLOSING THE STATUS MENU ON A PHONE (owner, 2026-12-06: "fix this dropdown
  close is not working propely in mobile view").

  While the menu was open, the first touch of a tap closed it and the page
  took pointer events again, so the same tap's click then landed on whatever
  was under the finger: on the menu's own button it opened the menu again, and
  on a link it followed the link. The menu now closes on the tap's click,
  which reaches nothing else. The fix is in the design system's `SelectContent`
  (packages/ui), so every select behaves the same; it is held here, on the menu
  the owner reported.
*/

beforeAll(() => {
  // jsdom lacks the pointer-capture and scrolling calls Radix Select makes.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => {
  document.querySelectorAll('[data-outside]').forEach((node) => node.remove());
});

/** The first touch (or press) of a tap, as the browser sends it. */
function press(target: Element, pointerType: 'touch' | 'mouse') {
  const event = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  fireEvent(target, event);
}

async function openMenu(onChange: (next: string) => void = () => {}) {
  render(<CampaignStatusMenu value="active" onChange={onChange} />);
  // Kept from before it opens: an open menu hides the rest of the page from
  // the accessibility tree.
  const trigger = screen.getByRole('combobox', { name: 'Show campaigns' });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: 'Enter' });
  expect(trigger).toHaveAttribute('data-state', 'open');
  // Radix starts listening for presses outside the menu on the next tick.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  return trigger;
}

/** A link elsewhere on the page, and whether it was followed. */
function linkOutside() {
  const link = document.createElement('a');
  link.href = '#elsewhere';
  link.textContent = 'Elsewhere';
  link.dataset.outside = '';
  document.body.append(link);
  const followed = vi.fn();
  link.addEventListener('click', followed);
  return { link, followed };
}

describe('CampaignStatusMenu on a touch screen', () => {
  it('closes when its own button is tapped, and stays closed', async () => {
    const trigger = await openMenu();

    press(trigger, 'touch');
    // Not on the touch itself: on the tap's click.
    expect(trigger).toHaveAttribute('data-state', 'open');
    fireEvent.click(trigger);

    // The click used to reopen it straight away.
    expect(trigger).toHaveAttribute('data-state', 'closed');
  });

  it('closes on a tap outside without following what was tapped', async () => {
    const trigger = await openMenu();
    const { link, followed } = linkOutside();

    press(link, 'touch');
    expect(trigger).toHaveAttribute('data-state', 'open');
    fireEvent.click(link);

    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(followed).not.toHaveBeenCalled();
  });

  it('still picks the option that is tapped', async () => {
    const onChange = vi.fn();
    const trigger = await openMenu(onChange);
    const option = screen.getByRole('option', { name: /Completed campaigns/ });

    press(option, 'touch');
    fireEvent.click(option);

    expect(onChange).toHaveBeenCalledWith('completed');
    expect(trigger).toHaveAttribute('data-state', 'closed');
  });

  it('lets a tap after a dismissed one through, so nothing is swallowed for good', async () => {
    const trigger = await openMenu();
    const { link, followed } = linkOutside();

    press(link, 'touch');
    fireEvent.click(link);
    expect(trigger).toHaveAttribute('data-state', 'closed');

    // The menu is closed now: the next tap is an ordinary tap.
    fireEvent.click(link);
    expect(followed).toHaveBeenCalledTimes(1);
  });
});

describe('CampaignStatusMenu with a mouse', () => {
  it('closes on the press outside, as before', async () => {
    const trigger = await openMenu();
    const { link } = linkOutside();

    press(link, 'mouse');

    expect(trigger).toHaveAttribute('data-state', 'closed');
  });

  it('closes on Escape and gives focus back to its button', async () => {
    const trigger = await openMenu();

    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });

    expect(trigger).toHaveAttribute('data-state', 'closed');
    // Radix returns focus on its next tick.
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

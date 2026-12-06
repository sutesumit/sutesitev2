import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import DeskKvm from '../index';
import DeskZoom, { type DeskZoomView } from '../DeskZoom';

beforeAll(() => {
  // jsdom has no layout, so nothing to observe; the figure keeps its default font size.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // The window tween asks whether to reduce motion.
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

const VIEWS: DeskZoomView[] = ['ports', 'usbC', 'hotkeyFlow', 'mwb', 'monitorPicker'];

describe('DeskZoom', () => {
  it.each(VIEWS)('renders the %s view as a captioned figure', (view) => {
    const { container } = render(<DeskZoom view={view} />);
    expect(container.querySelector('figure [role="img"]')).not.toBeNull();
    expect(container.querySelector('figcaption')?.textContent).toBeTruthy();
  });

  it('moves M2 to the chain when the ports zoom’s hotkey is pressed', () => {
    render(<DeskZoom view="ports" />);
    const img = screen.getByRole('img');
    expect(img.getAttribute('aria-label')).toContain('M2 shows L2 (LOQ) on its USB-C port');
    fireEvent.click(screen.getByRole('button', { name: 'Press Ctrl+Shift+Alt+M' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('M2 shows L1 (ROG) on its DP IN port');
  });

  it('replugs the original desk’s cable from the ports zoom', () => {
    render(<DeskZoom view="ports" variant="original" />);
    fireEvent.click(screen.getByRole('button', { name: 'Plug the monitors into L2 (LOQ)' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('M1 shows L2 (LOQ)');
  });

  it('picks a monitor in the picker', () => {
    render(<DeskZoom view="monitorPicker" />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('wrong serial');
    fireEvent.click(screen.getByRole('button', { name: 'Pick M2' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('M2 switches to DP');
  });
});

describe('DeskKvm ghost variant', () => {
  it('flips from the old script to the new one when the badge is clicked', () => {
    render(<DeskKvm variant="ghost" />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain("can't be seen");
    fireEvent.click(screen.getByRole('button', { name: 'Switch from: old script' }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('has moved to M1');
  });
});

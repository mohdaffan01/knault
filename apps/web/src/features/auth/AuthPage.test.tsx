// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPage } from './AuthPage';

function setValue(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function findButton(container: HTMLElement, text: string): HTMLButtonElement {
  const match = Array.from(container.querySelectorAll('button')).find((btn) =>
    btn.textContent?.includes(text),
  );
  if (!match) {
    throw new Error(`Button containing "${text}" not found`);
  }
  return match;
}

describe('AuthPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('shows Full name only in signup mode and toggles password visibility', () => {
    act(() => {
      root.render(
        <AuthPage
          mode="login"
          onSwitchMode={vi.fn()}
          onBackToLanding={vi.fn()}
          onLogin={vi.fn()}
          onSignup={vi.fn()}
          onGoogleAuth={vi.fn()}
        />,
      );
    });

    expect(container.querySelector('input[placeholder="Full name"]')).toBeNull();
    const passwordInput = container.querySelector<HTMLInputElement>(
      'input[placeholder="Password"]',
    )!;
    expect(passwordInput.type).toBe('password');

    act(() => {
      container
        .querySelector<HTMLButtonElement>('button[aria-label="Show password"]')!
        .click();
    });
    expect(passwordInput.type).toBe('text');

    act(() => {
      root.render(
        <AuthPage
          mode="signup"
          onSwitchMode={vi.fn()}
          onBackToLanding={vi.fn()}
          onLogin={vi.fn()}
          onSignup={vi.fn()}
          onGoogleAuth={vi.fn()}
        />,
      );
    });
    expect(container.querySelector('input[placeholder="Full name"]')).not.toBeNull();
  });

  it('validates email and password length before calling onLogin', () => {
    const onLogin = vi.fn();

    act(() => {
      root.render(
        <AuthPage
          mode="login"
          onSwitchMode={vi.fn()}
          onBackToLanding={vi.fn()}
          onLogin={onLogin}
          onSignup={vi.fn()}
          onGoogleAuth={vi.fn()}
        />,
      );
    });

    const form = container.querySelector('form')!;
    const emailInput = container.querySelector<HTMLInputElement>('input[type="email"]')!;
    const passwordInput = container.querySelector<HTMLInputElement>(
      'input[placeholder="Password"]',
    )!;

    act(() => {
      setValue(emailInput, 'invalid-email');
      setValue(passwordInput, '123456');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(onLogin).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Please enter a valid email address.');

    act(() => {
      setValue(emailInput, 'user@example.com');
      setValue(passwordInput, '123');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(onLogin).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Password must be at least 4 characters.');

    act(() => {
      setValue(emailInput, '  user@example.com  ');
      setValue(passwordInput, '1234');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onLogin).toHaveBeenCalledWith('user@example.com');
  });

  it('submits signup details, handles Google auth, forgot password, and mode switch', () => {
    const onSignup = vi.fn();
    const onSwitchMode = vi.fn();
    const onGoogleAuth = vi.fn();

    act(() => {
      root.render(
        <AuthPage
          mode="signup"
          onSwitchMode={onSwitchMode}
          onBackToLanding={vi.fn()}
          onLogin={vi.fn()}
          onSignup={onSignup}
          onGoogleAuth={onGoogleAuth}
        />,
      );
    });

    const form = container.querySelector('form')!;
    act(() => {
      setValue(container.querySelector('input[placeholder="Full name"]')!, 'Ada Lovelace');
      setValue(container.querySelector('input[type="email"]')!, 'ada@example.com');
      setValue(container.querySelector('input[placeholder="Password"]')!, 'secret');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(onSignup).toHaveBeenCalledWith('Ada Lovelace', 'ada@example.com');

    act(() => {
      findButton(container, 'Forgot password?').click();
    });
    expect(container.textContent).toContain('Password reset will be available');

    act(() => {
      findButton(container, 'Log in').click();
    });
    expect(onSwitchMode).toHaveBeenCalledWith('login');
    expect(container.textContent).not.toContain('Password reset will be available');

    act(() => {
      findButton(container, 'Sign in with Google').click();
    });
    expect(onGoogleAuth).toHaveBeenCalledTimes(1);
  });
});

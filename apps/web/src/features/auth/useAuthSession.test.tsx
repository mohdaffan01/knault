// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useAuthSession } from './useAuthSession';

const AUTH_STORAGE_KEY = 'knault_auth_user';

type SessionSnapshot = ReturnType<typeof useAuthSession>;

function Harness({ onRender }: { onRender: (session: SessionSnapshot) => void }) {
  const session = useAuthSession();
  onRender(session);
  return null;
}

describe('useAuthSession', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    localStorage.clear();
  });

  function mountSession() {
    let latest!: SessionSnapshot;
    act(() => {
      root.render(
        <Harness
          onRender={(s) => {
            latest = s;
          }}
        />,
      );
    });
    return () => latest;
  }

  it('restores a valid stored user and ignores corrupted localStorage JSON', () => {
    localStorage.setItem(AUTH_STORAGE_KEY, '{not-json');
    const getCorrupt = mountSession();
    expect(getCorrupt().user).toBeNull();
    expect(getCorrupt().isAuthenticated).toBe(false);

    act(() => {
      root.unmount();
    });
    root = createRoot(container);

    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ name: 'Ada', email: 'ada@example.com', provider: 'email' }),
    );
    const getStored = mountSession();
    expect(getStored().user).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      provider: 'email',
    });
    expect(getStored().isAuthenticated).toBe(true);
  });

  it('handles email login, signup fallback name, Google login, and logout', () => {
    const getSession = mountSession();

    act(() => {
      getSession().loginWithEmail('  dev@knault.app  ');
    });
    expect(getSession().user).toEqual({
      name: 'dev',
      email: 'dev@knault.app',
      provider: 'email',
    });
    expect(JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)!)).toEqual(getSession().user);

    act(() => {
      getSession().signupWithEmail('   ', '  alice@example.com ');
    });
    expect(getSession().user).toEqual({
      name: 'alice',
      email: 'alice@example.com',
      provider: 'email',
    });

    act(() => {
      getSession().setView('signup');
      getSession().loginWithGoogle();
    });
    expect(getSession().user).toEqual({
      name: 'Google User',
      email: 'user@gmail.com',
      provider: 'google',
    });

    act(() => {
      getSession().logout();
    });
    expect(getSession().user).toBeNull();
    expect(getSession().view).toBe('landing');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(getSession().isAuthenticated).toBe(false);
  });
});

// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { APP_SHORTCUTS, isEditableTarget } from './shortcuts';

describe('isEditableTarget', () => {
  it('returns false for null and non-HTMLElement targets', () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(document)).toBe(false);
    expect(isEditableTarget(document.createTextNode('text'))).toBe(false);
  });

  it.each(['input', 'textarea', 'select'] as const)(
    'returns true for <%s> elements',
    (tagName) => {
      const element = document.createElement(tagName);
      expect(isEditableTarget(element)).toBe(true);
    },
  );

  it('returns true for contenteditable="true" elements and nested children', () => {
    const container = document.createElement('div');
    container.setAttribute('contenteditable', 'true');
    const child = document.createElement('span');
    container.appendChild(child);

    expect(isEditableTarget(container)).toBe(true);
    expect(isEditableTarget(child)).toBe(true);
  });

  it.each(['div', 'button'] as const)(
    'returns false for <%s> elements',
    (tagName) => {
      const element = document.createElement(tagName);
      expect(isEditableTarget(element)).toBe(false);
    },
  );
});

describe('APP_SHORTCUTS', () => {
  it('contains unique id values', () => {
    const ids = APP_SHORTCUTS.map((shortcut) => shortcut.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has non-empty label, description, category, and keys for every entry', () => {
    expect(APP_SHORTCUTS.length).toBeGreaterThan(0);

    for (const shortcut of APP_SHORTCUTS) {
      expect(shortcut.label.trim()).not.toBe('');
      expect(shortcut.description.trim()).not.toBe('');
      expect(shortcut.category.trim()).not.toBe('');
      expect(shortcut.keys.length).toBeGreaterThan(0);
      for (const key of shortcut.keys) {
        expect(key.trim()).not.toBe('');
      }
    }
  });
});

export interface ShortcutDefinition {
  id: string;
  label: string;
  description: string;
  category: 'Sidebars' | 'General';
  keys: string[];
}

export const isMacPlatform =
  typeof navigator !== 'undefined' &&
  /mac/i.test(navigator.platform || navigator.userAgent);

const MOD_KEY = isMacPlatform ? '⌘' : 'Ctrl';

export const APP_SHORTCUTS: ShortcutDefinition[] = [
  {
    id: 'toggle-left-sidebar',
    label: 'Toggle left sidebar',
    description: 'Show or hide the navigation vault sidebar.',
    category: 'Sidebars',
    keys: [MOD_KEY, 'L'],
  },
  {
    id: 'toggle-right-sidebar',
    label: 'Toggle right sidebar',
    description: 'Show or hide the notes panel inside the Knowledge Graph.',
    category: 'Sidebars',
    keys: [MOD_KEY, 'R'],
  },
  {
    id: 'open-settings',
    label: 'Open Settings',
    description: 'Open or close the Settings dialog.',
    category: 'General',
    keys: [MOD_KEY, ','],
  },
  {
    id: 'upload-content',
    label: 'Upload content',
    description: 'Open the PDF upload modal.',
    category: 'General',
    keys: [MOD_KEY, 'U'],
  },
  {
    id: 'close-modal',
    label: 'Close modal / popover',
    description: 'Dismiss the currently open dialog or popover.',
    category: 'General',
    keys: ['Esc'],
  },
];

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

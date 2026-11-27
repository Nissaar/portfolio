// Command palette (Ctrl/⌘ K or "/"): jump to a section, open a project or a profile, run an action.
// Built with DOM nodes and textContent only.

import type { SiteData } from './terminal.ts';

interface Hooks {
  goTo(id: string): void;
  toggleTheme(): string;
  copy(text: string, message: string): void;
  focusTerminal(): void;
}

interface Item {
  group: string;
  label: string;
  hint: string;
  run: () => void;
}

const openUrl = (url: string) => {
  if (/^https:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
};

export function createPalette(data: SiteData, hooks: Hooks) {
  const items: Item[] = [
    ...data.sections.map((s) => ({ group: 'Go to', label: s.label, hint: `#${s.id}`, run: () => hooks.goTo(s.id) })),
    ...data.projects.map((p) => ({
      group: 'Projects',
      label: p.name,
      hint: p.url ? new URL(p.url).host.replace(/^www\./, '') : 'code',
      run: () => openUrl(p.url ?? p.repo ?? ''),
    })),
    ...Object.entries({
      GitHub: data.links.github,
      LinkedIn: data.links.linkedin,
      'Blog (JokerTech)': data.links.blog,
      'Resume (web)': data.links.resume,
      'Resume (PDF)': data.links.pdf,
      Credly: data.links.credly,
      'Source of this site': data.links.source,
    })
      .filter(([, url]) => Boolean(url))
      .map(([label, url]) => ({ group: 'Links', label, hint: '↗', run: () => openUrl(url!) })),
    { group: 'Actions', label: 'Copy email address', hint: data.email, run: () => hooks.copy(data.email, 'Email address copied') },
    { group: 'Actions', label: 'Toggle light / dark theme', hint: 'theme', run: () => void hooks.toggleTheme() },
    { group: 'Actions', label: 'Open the terminal', hint: '$_', run: () => hooks.focusTerminal() },
  ];

  const dialog = document.createElement('dialog');
  dialog.className = 'palette';
  dialog.setAttribute('aria-label', 'Command palette');

  const search = document.createElement('div');
  search.className = 'palette-search';
  const searchIcon = document.createElement('span');
  searchIcon.textContent = '⌕';
  searchIcon.setAttribute('aria-hidden', 'true');
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Jump to a section, project or link…';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'palette-list');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-label', 'Search');
  input.spellcheck = false;
  search.append(searchIcon, input);

  const list = document.createElement('ul');
  list.className = 'palette-list';
  list.id = 'palette-list';
  list.setAttribute('role', 'listbox');

  const foot = document.createElement('div');
  foot.className = 'palette-foot mono';
  foot.textContent = '↑↓ move · ↵ open · esc close';

  dialog.append(search, list, foot);
  document.body.append(dialog);

  let shown: Item[] = [];
  let active = 0;

  function render() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    shown = items.filter((i) => words.every((w) => `${i.group} ${i.label} ${i.hint}`.toLowerCase().includes(w)));
    active = Math.min(active, Math.max(0, shown.length - 1));
    list.replaceChildren();
    if (!shown.length) {
      const empty = document.createElement('li');
      empty.className = 'palette-empty';
      empty.textContent = 'Nothing found. Try "blog", "zardin" or "github".';
      list.append(empty);
      return;
    }
    let group = '';
    shown.forEach((item, index) => {
      if (item.group !== group) {
        group = item.group;
        const g = document.createElement('li');
        g.className = 'palette-group';
        g.setAttribute('role', 'presentation');
        g.textContent = group;
        list.append(g);
      }
      const li = document.createElement('li');
      li.className = 'palette-item';
      li.id = `palette-item-${index}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(index === active));
      const label = document.createElement('span');
      label.textContent = item.label;
      const hint = document.createElement('span');
      hint.className = 'hint';
      hint.textContent = item.hint;
      li.append(label, hint);
      li.addEventListener('mousemove', () => {
        if (active !== index) {
          active = index;
          highlight();
        }
      });
      li.addEventListener('click', () => choose(index));
      list.append(li);
    });
    input.setAttribute('aria-activedescendant', `palette-item-${active}`);
  }

  function highlight() {
    list.querySelectorAll('.palette-item').forEach((el) => el.setAttribute('aria-selected', String(el.id === `palette-item-${active}`)));
    input.setAttribute('aria-activedescendant', `palette-item-${active}`);
    document.getElementById(`palette-item-${active}`)?.scrollIntoView({ block: 'nearest' });
  }

  function choose(index: number) {
    const item = shown[index];
    if (!item) return;
    dialog.close();
    item.run();
  }

  function open() {
    if (dialog.open) return;
    input.value = '';
    active = 0;
    render();
    dialog.showModal();
    input.focus();
  }

  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active = (active + 1) % Math.max(1, shown.length);
      highlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = (active - 1 + shown.length) % Math.max(1, shown.length);
      highlight();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(active);
    }
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // click on the backdrop
  });

  document.querySelectorAll('[data-action="palette"]').forEach((b) => b.addEventListener('click', open));
  window.addEventListener('keydown', (e) => {
    const typing = (e.target as HTMLElement).closest('input, textarea, [contenteditable="true"]');
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    } else if (e.key === '/' && !typing && !dialog.open) {
      e.preventDefault();
      open();
    }
  });

  return { open };
}

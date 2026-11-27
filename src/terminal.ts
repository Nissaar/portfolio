// The hero terminal: a tiny shell over the site's own data. Output is built with DOM nodes
// and textContent only (no innerHTML), and links go through the same https-only check.

export interface SiteData {
  name: string;
  tagline: string;
  email: string;
  years: string;
  now: string[];
  links: Record<string, string | undefined>;
  projects: { id: string; name: string; kind: string; url: string | null; repo: string | null }[];
  certs: { title: string; provider: string; until: string | null; url: string }[];
  experience: { title: string; company: string; dates: string }[];
  skills: string[];
  sections: { id: string; label: string }[];
}

type Seg = string | { text: string; cls?: string; href?: string };
type Line = Seg[];

export interface TerminalHooks {
  toggleTheme(theme?: 'light' | 'dark'): string;
  copy(text: string, message: string): void;
  goTo(id: string): void;
  powerUp(): void;
}

const safeHref = (url: string) => (/^(https:|mailto:)/i.test(url) ? url : null);

export function createTerminal(root: HTMLElement, data: SiteData, hooks: TerminalHooks) {
  const body = root.querySelector<HTMLElement>('[data-term-body]')!;
  const form = root.querySelector<HTMLFormElement>('[data-term-form]')!;
  const input = form.querySelector<HTMLInputElement>('input')!;
  const history: string[] = [];
  let cursor = -1;
  let introCancelled = false; // set as soon as the visitor runs a command

  function print(line: Line, cls = 'out') {
    const p = document.createElement('p');
    p.className = cls;
    for (const seg of line) {
      if (typeof seg === 'string') {
        p.append(seg);
        continue;
      }
      const href = seg.href ? safeHref(seg.href) : null;
      const el = document.createElement(href ? 'a' : 'span');
      el.textContent = seg.text;
      if (seg.cls) el.className = seg.cls;
      if (href && el instanceof HTMLAnchorElement) {
        el.href = href;
        if (href.startsWith('https:')) {
          el.target = '_blank';
          el.rel = 'noopener noreferrer';
        }
      }
      p.append(el);
    }
    body.append(p);
    body.scrollTop = body.scrollHeight;
  }

  const echo = (cmd: string) => print([{ text: '$', cls: 'prompt' }, cmd], '');
  const out = (...segs: Seg[]) => print(segs);
  const link = (text: string, href: string): Seg => ({ text, href });
  const em = (text: string): Seg => ({ text, cls: 'em' });
  const hot = (text: string): Seg => ({ text, cls: 'hot' });
  const muted = (text: string): Seg => ({ text, cls: 'muted' });

  function open(url: string | null | undefined, label: string) {
    const href = url ? safeHref(url) : null;
    if (!href) return out({ text: `${label}: nothing to open`, cls: 'err' });
    out('opening ', link(label, href), muted(' …'));
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  function findProject(arg: string) {
    const q = arg.toLowerCase();
    return data.projects.find((p) => p.id === q || p.name.toLowerCase() === q || p.id.startsWith(q));
  }

  const files: Record<string, () => void> = {
    'about.txt': () => {
      out(em(data.name));
      out(data.tagline);
      out(`${data.years} years across Azure, AWS and GCP: Kubernetes, IaC, CI/CD, SRE.`);
    },
    'now.txt': () => data.now.forEach((n) => out('→ ', n)),
    'skills.txt': () => out(data.skills.join(' · ')),
    'contact.txt': () => {
      out('email    ', link(data.email, `mailto:${data.email}`));
      if (data.links.linkedin) out('linkedin ', link('linkedin.com/in/…', data.links.linkedin));
      if (data.links.github) out('github   ', link('github.com/Nissaar', data.links.github));
    },
  };

  const commands: Record<string, { help?: string; run: (args: string[]) => void }> = {
    help: {
      run: () => {
        out(em('available commands'));
        for (const [name, c] of Object.entries(commands)) if (c.help) out(`  ${name.padEnd(12)}`, muted(c.help));
        out(muted('  tip: ↑/↓ history, Tab completes, Ctrl+L clears'));
      },
    },
    whoami: { help: 'who is this?', run: () => out(`${data.name} · ${data.tagline}`) },
    ls: {
      help: 'list things (ls projects | certs | jobs)',
      run: ([what]) => {
        if (!what) return out(em('projects/  certs/  jobs/  '), Object.keys(files).join('  '));
        if (/^proj/.test(what)) return commands.projects.run([]);
        if (/^cert/.test(what)) return commands.certs.run([]);
        if (/^(jobs|exp)/.test(what)) return commands.jobs.run([]);
        out({ text: `ls: cannot access '${what}': no such directory`, cls: 'err' });
      },
    },
    cat: {
      help: 'read a file (cat about.txt)',
      run: ([file]) => {
        if (!file) return out({ text: 'cat: which file? try ls', cls: 'err' });
        const f = files[file] ?? files[`${file}.txt`];
        if (f) return f();
        if (/resume/.test(file)) return open(data.links.pdf, 'resume.pdf');
        out({ text: `cat: ${file}: no such file`, cls: 'err' });
      },
    },
    projects: {
      help: 'things I built',
      run: () => {
        for (const p of data.projects) out(em(p.id.padEnd(22)), p.kind, p.url ? muted('  ● live') : '');
        out(muted('open one with: open <name>'));
      },
    },
    certs: {
      help: 'certifications',
      run: () => {
        for (const c of data.certs) out(hot(c.provider.padEnd(10)), link(c.title, c.url), c.until ? muted(`  until ${c.until}`) : '');
      },
    },
    jobs: {
      help: 'where I worked',
      run: () => data.experience.forEach((e) => out(em(e.company.padEnd(14)), e.title, muted(`  ${e.dates.replace('--', '→')}`))),
    },
    open: {
      help: 'open a project or link (open github)',
      run: ([what = '']) => {
        const key = what.toLowerCase();
        if (key in data.links) return open(data.links[key], key);
        const p = findProject(key);
        if (p) return open(p.url ?? p.repo, p.name);
        out({ text: `open: unknown target '${what}'. try: ${Object.keys(data.links).join(', ')}, or a project`, cls: 'err' });
      },
    },
    cd: {
      help: 'jump to a section (cd blog)',
      run: ([where = '']) => {
        const s = data.sections.find((x) => x.id === where.replace(/^~?\/?/, '') || x.label.toLowerCase() === where.toLowerCase());
        if (!s) return out({ text: `cd: ${where || '?'}: try ${data.sections.map((x) => x.id).join(' ')}`, cls: 'err' });
        hooks.goTo(s.id);
        out(muted(`~/${s.id}`));
      },
    },
    contact: { help: 'how to reach me', run: () => files['contact.txt']() },
    email: {
      help: 'copy my email address',
      run: () => {
        hooks.copy(data.email, 'Email address copied');
        out('copied ', em(data.email), ' to your clipboard');
      },
    },
    neofetch: {
      help: 'system info, but it is me',
      run: () => {
        const art = ['   __  __  ___ ', '  |  \\/  |/ __|', '  | |\\/| | (_ |', '  |_|  |_|\\___|', '               '];
        const info: Line[] = [
          [em('nissaar'), '@', em('mgopee.me')],
          [muted('--------------------')],
          [hot('Role:   '), data.tagline],
          [hot('Uptime: '), `${data.years} years`],
          [hot('Clouds: '), 'Azure, AWS, GCP, OCI, Scaleway'],
          [hot('Shell:  '), 'bash, with strong opinions'],
          [hot('Certs:  '), String(data.certs.length)],
          [hot('Base:   '), 'Mauritius 🇲🇺'],
        ];
        const rows = Math.max(art.length, info.length);
        for (let i = 0; i < rows; i++) out({ text: (art[i] ?? ''.padEnd(15)).padEnd(16), cls: 'em' }, ...(info[i] ?? []));
      },
    },
    uptime: { help: 'how long I have been at this', run: () => out(`up ${data.years} years, load average: curious, caffeinated, calm`) },
    kubectl: {
      run: (args) => {
        if (args[0] !== 'get') return out({ text: 'error: try "kubectl get pods"', cls: 'err' });
        out(muted('NAME'.padEnd(28) + 'READY   STATUS    AGE'));
        for (const p of data.projects) out(`${p.id}-7f9c`.padEnd(28), '1/1     ', { text: 'Running', cls: 'ok' }, '   ∞');
      },
    },
    theme: {
      help: 'switch theme (theme light | dark)',
      run: ([t]) => out('theme: ', em(hooks.toggleTheme(t === 'light' || t === 'dark' ? t : undefined))),
    },
    date: { run: () => out(new Date().toString()) },
    echo: { run: (args) => out(args.join(' ')) },
    history: { run: () => history.forEach((h, i) => out(muted(String(i + 1).padStart(3)), `  ${h}`)) },
    clear: { help: 'clear the screen', run: () => body.replaceChildren() },
    sudo: {
      run: (args) => {
        if (/hire/.test(args.join(' '))) {
          out({ text: '[sudo] permission granted. Taking you to contact…', cls: 'ok' });
          return hooks.goTo('contact');
        }
        out({ text: `${'nissaar'} is not in the sudoers file. This incident will be reported.`, cls: 'err' });
        out(muted('(try: sudo hire-me)'));
      },
    },
    rm: { run: () => out({ text: 'Nice try. Backups are tested, restores are drilled, and the on-call SRE is me.', cls: 'hot' }) },
    vim: { run: () => out('You are now trapped in vim. Just kidding: ', em(':q'), ' is on the house.') },
    exit: { run: () => out('There is no exit, only ', em('contact'), '.') },
    hire: { run: () => commands.sudo.run(['hire-me']) },
    konami: { run: () => hooks.powerUp() },
  };

  function run(raw: string) {
    if (!introCancelled) {
      introCancelled = true;
      body.querySelector('.typing')?.remove();
    }
    const line = raw.trim();
    echo(line);
    if (!line) return;
    history.push(line);
    cursor = history.length;
    const [name, ...args] = line.split(/\s+/);
    const cmd = commands[name.toLowerCase()];
    if (cmd) cmd.run(args);
    else out({ text: `command not found: ${name}`, cls: 'err' }, muted('  (type help)'));
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run(input.value);
    input.value = '';
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && history.length) {
      e.preventDefault();
      cursor = Math.max(0, cursor - 1);
      input.value = history[cursor] ?? '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      cursor = Math.min(history.length, cursor + 1);
      input.value = history[cursor] ?? '';
    } else if (e.key === 'Tab') {
      const parts = input.value.split(/\s+/);
      if (parts.length === 1 && parts[0]) {
        const match = Object.keys(commands).filter((c) => c.startsWith(parts[0].toLowerCase()));
        if (match.length) {
          e.preventDefault();
          if (match.length === 1) input.value = `${match[0]} `;
          else out(muted(match.join('  ')));
        }
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      body.replaceChildren();
    }
  });

  body.addEventListener('click', () => {
    if (!window.getSelection()?.toString()) input.focus({ preventScroll: true });
  });

  /** Replay the intro as if typed, then hand over to the visitor. */
  async function intro(animate: boolean) {
    const steps: [string, () => void][] = [
      ['whoami', () => commands.whoami.run([])],
      ['cat now.txt', () => files['now.txt']()],
      ['uptime', () => commands.uptime.run([])],
    ];
    body.replaceChildren();
    for (const [cmd, show] of steps) {
      if (introCancelled) return;
      if (animate) {
        const p = document.createElement('p');
        p.className = 'typing';
        const prompt = document.createElement('span');
        prompt.className = 'prompt';
        prompt.textContent = '$';
        const typed = document.createElement('span');
        const caret = document.createElement('span');
        caret.className = 'cursor';
        p.append(prompt, typed, caret);
        body.append(p);
        for (const ch of cmd) {
          if (introCancelled) return;
          typed.textContent += ch;
          await new Promise((r) => setTimeout(r, 38 + Math.random() * 40));
        }
        await new Promise((r) => setTimeout(r, 180));
        p.remove();
        if (introCancelled) return;
      }
      echo(cmd);
      show();
    }
    if (!introCancelled) out(muted('type '), em('help'), muted(' to look around, or '), em('neofetch'), muted(' for fun.'));
  }

  return { run, intro };
}

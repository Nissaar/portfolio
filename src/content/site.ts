// Everything the portfolio shows that is NOT in resume.json: links, live apps, homelab,
// the extra projects and the personality bits. Edit this file to change the site; edit
// resume.json in the Resume repo to change experience, certifications or skills.

export const SITE = {
  url: 'https://www.mgopee.me',
  shortName: 'Nissaar Gopee',
  handle: 'nissaar',
  role: 'Cloud & DevOps Engineer · SRE',
  location: 'Port Louis, Mauritius',
  hero: {
    kicker: 'Hi, I keep things up.',
    lead:
      'I design, automate and run cloud platforms across Azure, AWS and GCP, and spend my evenings building and self-hosting my own apps on infrastructure I wrote as code.',
  },
  now: [
    'Cloud & DevOps engineering at AQR8',
    'Running a free-tier Kubernetes cluster with Flux GitOps',
    'Building Zardin, a garden app for my family',
    'Writing about all of it on JokerTech',
  ],
  links: {
    blog: 'https://blog.mgopee.page',
    blogFeed: 'https://blog.mgopee.page/rss/',
    resume: 'https://resume.mgopee.page',
    resumePdf: 'https://resume.mgopee.page/resume.pdf',
    source: 'https://github.com/Nissaar/portfolio',
  },
  freeTierPost: {
    title: 'I made my free-tier setup public, and most of the work was removing me from it',
    url: 'https://blog.mgopee.page/free-tier-setup-public-removing-me/',
  },
};

export type Tag = 'live' | 'oss' | 'private' | 'android' | 'web' | 'beta';

export interface Project {
  id: string;
  name: string;
  /** Use the bullets of the resume.json project with this name. */
  resumeName?: string;
  kind: string;
  blurb: string;
  url?: string;
  urlLabel?: string;
  repo?: string;
  releases?: string;
  tags: Tag[];
  stack: string[];
  featured?: boolean;
}

export const PROJECTS: Project[] = [
  {
    id: 'nulapess',
    name: 'Nulapess',
    resumeName: 'Fishing Tracker Pro',
    kind: 'Fishing companion',
    blurb:
      'Fishing Tracker Pro for Mauritius anglers: tides, weather, moon phase and solunar windows, with catch logging and analytics across trips.',
    url: 'https://www.nulapess.app',
    repo: 'https://github.com/Nissaar/fishing-tracker',
    tags: ['live', 'web', 'oss'],
    stack: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Docker', 'Traefik'],
    featured: true,
  },
  {
    id: 'qasida',
    name: 'Qasida Library',
    resumeName: 'Qasida App',
    kind: 'Searchable poetry library',
    blurb:
      'Crawls qasida and naat poetry from many sites, repairs Arabic-script text, OCRs scanned pages, translates offline and serves it all with full-text search.',
    url: 'https://www.qasidalibrary.com',
    repo: 'https://github.com/Nissaar/qasida_app',
    tags: ['live', 'web', 'oss'],
    stack: ['Django', 'Celery', 'Redis', 'PostgreSQL', 'Tesseract OCR', 'Argos Translate'],
    featured: true,
  },
  {
    id: 'zardin',
    name: 'Zardin',
    kind: 'Garden & plant-care PWA',
    blurb:
      'Built for my family first: plants, watering schedules with push reminders, care logs and photos. Multi-tenant and white-label from day one, so it can grow into a SaaS.',
    url: 'https://zardin.nissaar.com',
    urlLabel: 'Private beta',
    tags: ['live', 'web', 'private', 'beta'],
    stack: ['TypeScript', 'React', 'Express 5', 'Drizzle', 'PostgreSQL', 'Web Push', 'Playwright'],
    featured: true,
  },
  {
    id: 'jewelms',
    name: 'JewelMS',
    resumeName: 'JewelMS',
    kind: 'Jewellery shop management',
    blurb:
      'Stock, point of sale, receipts, orders, customers, reports and audit logs with role-based permissions, plus ID-card OCR and barcode scanning in an installable PWA.',
    url: 'https://demo3.mgopee.page',
    urlLabel: 'Live demo',
    tags: ['live', 'web', 'private'],
    stack: ['React 19', 'TypeScript', 'Express', 'PostgreSQL', 'Drizzle', 'Playwright'],
  },
  {
    id: 'zakaat',
    name: 'Zakaat.info',
    resumeName: 'Zakat Calculator',
    kind: 'Zakat calculator',
    blurb:
      'Zakat on gold, silver and cash following the Hanafi school, with Nisaab checks, purity conversion and clear guidance. Static, fast, deployed on Cloudflare Pages.',
    url: 'https://www.zakaat.info',
    repo: 'https://github.com/Nissaar/zakaat--calculator',
    tags: ['live', 'web', 'oss'],
    stack: ['TypeScript', 'Vite', 'Cloudflare Pages', 'GitHub Actions'],
  },
  {
    id: 'photo-sweep',
    name: 'Photo Sweep',
    kind: 'Nextcloud photo cleaner',
    blurb:
      'Go through a Nextcloud photo library one photo at a time, month by month: keep or delete with a swipe. Nothing leaves your server: no account, no analytics.',
    repo: 'https://github.com/Nissaar/photo-sweep',
    releases: 'https://github.com/Nissaar/photo-sweep/releases/latest',
    tags: ['android', 'oss'],
    stack: ['Kotlin', 'Android', 'Nextcloud', 'AGPL-3.0'],
  },
  {
    id: 'google-photos-cleaner',
    name: 'Google Photos Cleaner',
    resumeName: 'Google Photos Cleaner (Android)',
    kind: 'Android app',
    blurb:
      'Swipe through a Google Photos library month by month. Works around the 2025 Photos API removal from inside an embedded WebView, so no Google credential is ever stored.',
    repo: 'https://github.com/Nissaar/google-photos-cleaner',
    releases: 'https://github.com/Nissaar/google-photos-cleaner/releases/latest',
    tags: ['android', 'oss'],
    stack: ['Kotlin', 'Android', 'SQLCipher', 'Android Keystore', 'Biometrics'],
  },
  {
    id: 'salat-times',
    name: 'Salat Times Mauritius',
    kind: 'Prayer times web app',
    blurb:
      'Prayer times for 200+ towns and villages in Mauritius and Rodrigues, with altitude adjustments, Hanafi and Shafi’i methods, GPS lookup and an admin approval workflow.',
    repo: 'https://github.com/Nissaar/salat-times-mauritius',
    tags: ['web', 'oss'],
    stack: ['Node.js', 'Express', 'MariaDB', 'Docker', 'Nginx'],
  },
];

export const TAG_LABELS: Record<Tag, string> = {
  live: 'Live',
  web: 'Web',
  android: 'Android',
  oss: 'Open source',
  private: 'Private source',
  beta: 'Beta',
};

/** Public infrastructure-as-code repositories (the "free tier, as code" series). */
export const IAC_REPOS = [
  {
    name: 'oracle-always-free',
    url: 'https://github.com/Nissaar/oracle-always-free',
    blurb: 'Network, a small Arm Kubernetes cluster, buckets, Vault, keyless GitHub login and spending caps.',
    stack: ['OpenTofu', 'OCI', 'OKE'],
  },
  {
    name: 'k8s-free-gitops',
    url: 'https://github.com/Nissaar/k8s-free-gitops',
    blurb: 'Flux GitOps for that cluster: ingress, secrets, policies, monitoring and optional layers.',
    stack: ['Flux', 'Kyverno', 'Prometheus'],
  },
  {
    name: 'cloudflare-free',
    url: 'https://github.com/Nissaar/cloudflare-free',
    blurb: 'Cloudflare free plan as code: tunnel, Access logins, R2 bucket and a failover Worker.',
    stack: ['OpenTofu', 'Workers', 'Zero Trust'],
  },
  {
    name: 'gcp-always-free',
    url: 'https://github.com/Nissaar/gcp-always-free',
    blurb: 'One tiny Google Cloud VM inside the free tier, with a budget and a billing kill switch.',
    stack: ['OpenTofu', 'GCP', 'Budgets'],
  },
];

/** The homelab, described at the level of tools: no hostnames, addresses or private services. */
export const HOMELAB = {
  edge: {
    title: 'Edge',
    sub: 'Cloudflare',
    items: ['DNS & WAF', 'Zero Trust Access', 'Tunnel', 'Failover Worker', 'Pages'],
  },
  nodes: [
    {
      title: 'Main server',
      sub: 'VPS · docker-compose',
      items: ['Traefik', 'Authelia SSO', 'my own apps', 'Nextcloud', 'NocoBase', 'ntfy', 'ChatOps bot'],
    },
    {
      title: 'Kubernetes',
      sub: 'Oracle Cloud · Arm · Always Free',
      items: ['Flux GitOps', 'Kyverno', 'Trivy Operator', 'External Secrets + Vault', 'kube-prometheus-stack'],
    },
    {
      title: 'Lookout',
      sub: 'GCP free tier VM',
      items: ['Off-site Uptime Kuma', 'billing kill switch'],
    },
  ],
  rails: [
    { title: 'Observe', items: ['Grafana Cloud', 'Alloy', 'Uptime Kuma', 'ntfy push', 'alerts answered by ChatOps'] },
    { title: 'Deliver', items: ['GitHub Actions', 'GHCR', 'Renovate', 'CodeQL · Trivy · Gitleaks', 'GitLab mirrors'] },
    { title: 'Secure', items: ['OpenTofu', 'sops + age', 'least-privilege tokens', 'OS patch alerts'] },
  ],
};

/** Short labels and accent colours for certification providers. */
export const PROVIDERS: Record<string, { label: string; hue: number }> = {
  AWS: { label: 'AWS', hue: 32 },
  Azure: { label: 'Azure', hue: 206 },
  GCP: { label: 'Google Cloud', hue: 140 },
  Scaleway: { label: 'Scaleway', hue: 270 },
  Dynatrace: { label: 'Dynatrace', hue: 190 },
};

/** Skills shown first, as "daily drivers". */
export const DAILY_DRIVERS = [
  'Kubernetes',
  'Terraform / OpenTofu',
  'Docker',
  'GitHub Actions',
  'Azure DevOps',
  'Ansible',
  'Python',
  'Bash',
  'Grafana',
  'Dynatrace',
  'Cloudflare',
  'Linux',
];

export const HOBBY_ICONS: Record<string, string> = {
  anime: '⛩️',
  martial: '🥋',
  blog: '✍️',
  learn: '🧠',
  game: '🧩',
  movie: '🎬',
};

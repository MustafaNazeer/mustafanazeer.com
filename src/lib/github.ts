export type GithubData = {
  weeks: { date: string; count: number }[][];
  total: number;
  pinned: { name: string; description: string; url: string; language: string | null; stars: number }[];
  languages: { name: string; share: number }[];
};

type RepoLangs = {
  isFork: boolean;
  isPrivate: boolean;
  languages: { name: string; size: number }[];
};

const TOP = 6;

export function languageShares(repos: RepoLangs[]): { name: string; share: number }[] {
  const sizes = new Map<string, number>();
  for (const repo of repos) {
    if (repo.isFork || repo.isPrivate) continue;
    for (const l of repo.languages) sizes.set(l.name, (sizes.get(l.name) ?? 0) + l.size);
  }
  const sorted = [...sizes.entries()].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((a, [, s]) => a + s, 0);
  if (total === 0) return [];
  const top = sorted.slice(0, TOP);
  const rest = sorted.slice(TOP).reduce((a, [, s]) => a + s, 0);
  const out = top.map(([name, s]) => ({ name, share: s / total }));
  if (rest > 0) out.push({ name: 'Other', share: rest / total });
  return out;
}

export function parseGithub(raw: unknown): GithubData {
  const user = (raw as any)?.data?.user;
  if (!user) throw new Error('GitHub response has no user');
  const cal = user.contributionsCollection.contributionCalendar;
  const weeks = cal.weeks.map((w: any) =>
    w.contributionDays.map((d: any) => ({ date: d.date as string, count: d.contributionCount as number })),
  );
  const pinned = (user.pinnedItems?.nodes ?? [])
    .filter((n: any) => n && n.name)
    .map((n: any) => ({
      name: n.name as string,
      description: (n.description ?? '') as string,
      url: n.url as string,
      language: (n.primaryLanguage?.name ?? null) as string | null,
      stars: (n.stargazerCount ?? 0) as number,
    }));
  const repos: RepoLangs[] = (user.repositories?.nodes ?? [])
    .filter((r: any) => r)
    .map((r: any) => ({
      isFork: !!r.isFork,
      isPrivate: !!r.isPrivate,
      languages: (r.languages?.edges ?? [])
        .filter((e: any) => e && e.node?.name)
        .map((e: any) => ({ name: e.node.name as string, size: Number(e.size) || 0 })),
    }));
  return { weeks, total: cal.totalContributions, pinned, languages: languageShares(repos) };
}

const query = (login: string) => `{ user(login: ${JSON.stringify(login)}) {
  contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }
  pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { name description url stargazerCount primaryLanguage { name } } } }
  repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC) { nodes { isFork isPrivate languages(first: 10) { edges { size node { name } } } } }
} }`;

export async function loadGithub(login: string, token: string | undefined): Promise<GithubData | null> {
  if (!token) {
    console.warn('[github] GITHUB_TOKEN is not set, skipping GitHub data.');
    return null;
  }
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: query(login) }),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const json = await res.json();
    if (json?.errors?.length) throw new Error('GraphQL errors');
    return parseGithub(json);
  } catch (err) {
    console.warn(`[github] Could not load GitHub data: ${(err as Error).message}`);
    return null;
  }
}

let cached: Promise<GithubData | null> | undefined;

/** One fetch (and at most one warning) per build, shared by every page render. */
export function loadGithubOnce(login: string, token: string | undefined): Promise<GithubData | null> {
  cached ??= loadGithub(login, token);
  return cached;
}

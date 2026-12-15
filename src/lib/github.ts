export type GithubData = {
  weeks: { date: string; count: number }[][];
  total: number;
  pinned: { name: string; description: string; url: string; language: string | null; stars: number }[];
};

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
  return { weeks, total: cal.totalContributions, pinned };
}

const query = (login: string) => `{ user(login: ${JSON.stringify(login)}) {
  contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }
  pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { name description url stargazerCount primaryLanguage { name } } } }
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

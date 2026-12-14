import { describe, it, expect, vi, afterEach } from 'vitest';
import fixture from '../fixtures/github.json';
import { parseGithub, languageShares, loadGithub } from '../../src/lib/github';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const repos = fixture.data.user.repositories.nodes.map((r) => ({
  isFork: r.isFork,
  isPrivate: r.isPrivate,
  languages: r.languages.edges.map((e) => ({ name: e.node.name, size: e.size })),
}));

describe('github', () => {
  it('parses calendar and pins', () => {
    const d = parseGithub(fixture);
    expect(d.weeks).toHaveLength(2);
    expect(d.total).toBe(14);
    expect(d.weeks[0][1]).toEqual({ date: '2026-11-30', count: 3 });
    expect(d.pinned.map((p) => p.name)).toEqual(['alpha-engine', 'beta-notes']);
    expect(d.pinned[1].description).toBe('');
    expect(d.pinned[1].language).toBeNull();
    expect(d.languages.map((l) => l.name)).toEqual(['TypeScript', 'Python']);
  });

  it('languages skip forks', () => {
    const shares = languageShares(repos);
    expect(shares.find((s) => s.name === 'Go')).toBeUndefined();
    expect(shares.find((s) => s.name === 'TypeScript')?.share).toBeCloseTo(0.75);
    expect(shares.find((s) => s.name === 'Python')?.share).toBeCloseTo(0.25);
  });

  it('groups past the top six into Other', () => {
    const many = [{
      isFork: false,
      isPrivate: false,
      languages: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((name, i) => ({ name, size: 100 - i })),
    }];
    const shares = languageShares(many);
    expect(shares).toHaveLength(7);
    expect(shares[6].name).toBe('Other');
    expect(shares.reduce((a, s) => a + s.share, 0)).toBeCloseTo(1);
  });

  it('missing token', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await loadGithub('MustafaNazeer', undefined)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it('API failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('bad', { status: 502 })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await loadGithub('MustafaNazeer', 'tok')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('loads on success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(fixture), { status: 200 })));
    const d = await loadGithub('MustafaNazeer', 'tok');
    expect(d?.total).toBe(14);
  });

  it('skips null entries individually', () => {
    const raw = structuredClone(fixture) as any;
    raw.data.user.pinnedItems.nodes.unshift(null, {});
    raw.data.user.repositories.nodes.unshift(null);
    raw.data.user.repositories.nodes[1].languages.edges.unshift(null, { size: 5, node: null });
    const d = parseGithub(raw);
    expect(d.pinned.map((p) => p.name)).toEqual(['alpha-engine', 'beta-notes']);
    expect(d.languages.map((l) => l.name)).toEqual(['TypeScript', 'Python']);
  });

  it('falls back with one warning when the response cannot be parsed', async () => {
    const bad = { data: { user: { contributionsCollection: null } } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(bad), { status: 200 })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await loadGithub('MustafaNazeer', 'tok')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

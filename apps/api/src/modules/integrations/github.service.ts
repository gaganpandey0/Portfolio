import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';

interface GitHubRepoSummary {
  name: string;
  description: string | null;
  url: string;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
}

export interface DeveloperActivityPayload {
  github: {
    username: string;
    profileUrl: string;
    publicRepos: number | null;
    followers: number | null;
    repositories: GitHubRepoSummary[];
    syncedAt: string | null;
    status: 'live' | 'cached' | 'unavailable';
  };
  leetcode: {
    username: string;
    profileUrl: string;
    problemsSolved: number;
    badges: string[];
  };
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cachedGitHubSchema = z.object({
  username: z.string(),
  profileUrl: z.string().url(),
  publicRepos: z.number().nullable(),
  followers: z.number().nullable(),
  repositories: z.array(
    z.object({
      name: z.string(),
      description: z.string().nullable(),
      url: z.string().url(),
      language: z.string().nullable(),
      stars: z.number(),
      forks: z.number(),
      updatedAt: z.string(),
    }),
  ),
  syncedAt: z.string().nullable(),
});

function parseCachedGitHub(value: Prisma.JsonValue) {
  const result = cachedGitHubSchema.safeParse(value);
  return result.success ? result.data : null;
}

async function fetchGitHubFromUpstream(username: string) {
  const safeUser = encodeURIComponent(username.replace(/[^a-zA-Z0-9-]/g, ''));
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'gagan-portfolio-server',
  };
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${safeUser}`, { headers, signal: controller.signal }),
      fetch(`https://api.github.com/users/${safeUser}/repos?sort=updated&per_page=6&type=owner`, {
        headers,
        signal: controller.signal,
      }),
    ]);
    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub HTTP ${userRes.status}/${reposRes.status}`);
    }
    const userJson = (await userRes.json()) as {
      public_repos?: number;
      followers?: number;
      html_url?: string;
    };
    const reposJson = (await reposRes.json()) as Array<{
      name: string;
      description: string | null;
      html_url: string;
      language: string | null;
      stargazers_count: number;
      forks_count: number;
      updated_at: string;
      fork: boolean;
    }>;

    return {
      username,
      profileUrl: userJson.html_url ?? `https://github.com/${safeUser}`,
      publicRepos: userJson.public_repos ?? null,
      followers: userJson.followers ?? null,
      repositories: reposJson
        .filter((r) => !r.fork)
        .slice(0, 6)
        .map((r) => ({
          name: r.name,
          description: r.description,
          url: r.html_url,
          language: r.language,
          stars: r.stargazers_count,
          forks: r.forks_count,
          updatedAt: r.updated_at,
        })),
      syncedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getDeveloperActivity(): Promise<DeveloperActivityPayload> {
  const settingsRow = await prisma.siteSetting.findUnique({ where: { key: 'developer_activity' } });
  const settingVal = (settingsRow?.valueJson ?? {}) as {
    githubUsername?: string;
    leetcodeUsername?: string;
    leetcodeProblemsSolved?: number;
    leetcodeBadges?: string[];
  };

  const githubUsername = settingVal.githubUsername || env.GITHUB_USERNAME || 'gaganpandey0';
  const cacheKey = `profile:${githubUsername}`;
  const cached = await prisma.integrationCache.findUnique({
    where: { provider_cacheKey: { provider: 'github', cacheKey } },
  });

  const now = new Date();
  const cachedPayload = cached ? parseCachedGitHub(cached.payloadJson) : null;
  let githubData: DeveloperActivityPayload['github'] = {
    username: githubUsername,
    profileUrl: `https://github.com/${githubUsername}`,
    publicRepos: null,
    followers: null,
    repositories: [],
    syncedAt: null,
    status: 'unavailable',
  };

  if (cached && cached.expiresAt > now && cachedPayload) {
    githubData = { ...cachedPayload, status: 'cached' };
  } else if (!env.isTest) {
    try {
      const fresh = await fetchGitHubFromUpstream(githubUsername);
      await prisma.integrationCache.upsert({
        where: { provider_cacheKey: { provider: 'github', cacheKey } },
        create: {
          provider: 'github',
          cacheKey,
          payloadJson: fresh as unknown as Prisma.InputJsonValue,
          fetchedAt: now,
          expiresAt: new Date(now.getTime() + CACHE_TTL_MS),
          lastError: null,
        },
        update: {
          payloadJson: fresh as unknown as Prisma.InputJsonValue,
          fetchedAt: now,
          expiresAt: new Date(now.getTime() + CACHE_TTL_MS),
          lastError: null,
        },
      });
      githubData = { ...fresh, status: 'live' };
    } catch (err) {
      if (cachedPayload) {
        githubData = { ...cachedPayload, status: 'cached' };
      }
      await prisma.integrationCache
        .update({
          where: { provider_cacheKey: { provider: 'github', cacheKey } },
          data: { lastError: (err as Error).message },
        })
        .catch(() => undefined);
    }
  }

  return {
    github: githubData,
    leetcode: {
      username: settingVal.leetcodeUsername || 'prathampandey_1005',
      profileUrl: `https://leetcode.com/u/${settingVal.leetcodeUsername || 'prathampandey_1005'}/`,
      problemsSolved: settingVal.leetcodeProblemsSolved ?? 200,
      badges: settingVal.leetcodeBadges ?? ['50 Days Badge', '100 Days Badge'],
    },
  };
}

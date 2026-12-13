import fs from 'node:fs/promises';
import path from 'node:path';
import { Router, type Request, type Response } from 'express';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../middleware/validate.js';
import {
  getPublicBlogPostBySlug,
  getPublicBlogPosts,
  getPublicCaseStudies,
  getPublicCaseStudyBySlug,
  getPublicProfile,
  getPublicProjectBySlug,
  getPublicProjects,
} from '../public/public.service.js';

export const seoRouter = Router();

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getBaseUrl(): string {
  return env.isProduction ? 'https://gaganpandey.me' : env.APP_URL.replace(/\/$/, '');
}

seoRouter.get('/robots.txt', (_req: Request, res: Response) => {
  const base = getBaseUrl();
  res
    .type('text/plain')
    .send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /admin/',
        'Disallow: /api/',
        `Sitemap: ${base}/sitemap.xml`,
      ].join('\n'),
    );
});

seoRouter.get(
  '/sitemap.xml',
  asyncHandler(async (_req: Request, res: Response) => {
    const base = getBaseUrl();
    const [projects, caseStudies, posts] = await Promise.all([
      getPublicProjects(),
      getPublicCaseStudies(),
      getPublicBlogPosts(),
    ]);

    const staticPaths = [
      '/',
      '/projects',
      '/engineering',
      '/about',
      '/resume',
      '/contact',
      '/privacy',
    ];
    const urls: Array<{ loc: string; lastmod?: string }> = staticPaths.map((p) => ({
      loc: `${base}${p}`,
    }));

    for (const p of projects) {
      urls.push({
        loc: `${base}/projects/${String(p.slug)}`,
        lastmod: p.updatedAt ? String(p.updatedAt).slice(0, 10) : undefined,
      });
    }
    for (const c of caseStudies) {
      urls.push({
        loc: `${base}/engineering/${String(c.slug)}`,
        lastmod: c.updatedAt ? String(c.updatedAt).slice(0, 10) : undefined,
      });
    }
    if (posts.length > 0) {
      urls.push({ loc: `${base}/blog` });
      for (const b of posts) {
        urls.push({
          loc: `${base}/blog/${String(b.slug)}`,
          lastmod: b.updatedAt ? String(b.updatedAt).slice(0, 10) : undefined,
        });
      }
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`,
  )
  .join('\n')}
</urlset>`;

    res.type('application/xml').send(xml);
  }),
);

/** Resolves route-level metadata and JSON-LD directly from PostgreSQL published records. */
export async function resolveRouteSeo(pathname: string) {
  const base = getBaseUrl();
  const cleanPath = pathname.split('?')[0] || '/';
  const profile = await getPublicProfile().catch(() => null);
  const ownerName = profile?.fullName || 'Gagan Pandey';
  const defaultTitle = `${ownerName} — Software Engineer`;
  const defaultDesc =
    profile?.shortBio ||
    'Software engineer building reliable applications, optimizing backend systems, and automating workflows.';

  let title = defaultTitle;
  let description = defaultDesc;
  let ogType = 'website';
  let robots = 'index, follow';
  const jsonLd: Record<string, unknown>[] = [];

  if (cleanPath.startsWith('/admin')) {
    return {
      title: 'GP Studio — Admin',
      description: 'GP Studio content management workspace',
      canonical: `${base}${cleanPath}`,
      ogType: 'website',
      robots: 'noindex, nofollow',
      jsonLd: [],
    };
  }

  if (cleanPath === '/') {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      mainEntity: {
        '@type': 'Person',
        name: ownerName,
        jobTitle: profile?.designation || 'Junior Software Engineer',
        worksFor: { '@type': 'Organization', name: profile?.currentCompany || 'Virim Infotech' },
        url: base,
        sameAs: profile?.socialLinks?.map((l) => l.url) ?? [],
      },
    });
  } else if (cleanPath.startsWith('/projects/')) {
    const slug = cleanPath.replace('/projects/', '');
    const proj = await getPublicProjectBySlug(slug).catch(() => null);
    if (proj) {
      title = `${String(proj.title)} — ${ownerName}`;
      description = String(proj.shortDescription ?? defaultDesc);
    }
  } else if (cleanPath.startsWith('/engineering/')) {
    const slug = cleanPath.replace('/engineering/', '');
    const cs = await getPublicCaseStudyBySlug(slug).catch(() => null);
    if (cs) {
      title = `${String(cs.title)} — Engineering Case Study`;
      description = String(cs.summary ?? defaultDesc);
    }
  } else if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.replace('/blog/', '');
    const post = await getPublicBlogPostBySlug(slug).catch(() => null);
    if (post) {
      title = String(post.seoTitle || `${String(post.title)} — ${ownerName}`);
      description = String(post.seoDescription || post.excerpt || defaultDesc);
      ogType = 'article';
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: String(post.title),
        description,
        author: { '@type': 'Person', name: ownerName },
        datePublished: post.publishedAt,
      });
    }
  } else if (cleanPath === '/projects') {
    title = `Projects — ${ownerName}`;
    description = 'Personal and freelance software engineering projects.';
  } else if (cleanPath === '/engineering') {
    title = `Engineering Case Studies — ${ownerName}`;
    description =
      'Backend optimization, ETL pipelines, cloud security, and system design case studies.';
  } else if (cleanPath === '/about') {
    title = `About — ${ownerName}`;
  } else if (cleanPath === '/resume') {
    title = `Resume — ${ownerName}`;
  } else if (cleanPath === '/contact') {
    title = `Contact — ${ownerName}`;
  } else if (cleanPath === '/privacy') {
    title = `Privacy Policy — ${ownerName}`;
  }

  return {
    title,
    description,
    canonical: `${base}${cleanPath}`,
    ogType,
    robots,
    jsonLd,
  };
}

/** Serves the built SPA index.html with live database SEO tags injected for crawlers. */
export async function serveDynamicSeoHtml(
  distDir: string,
  req: Request,
  res: Response,
): Promise<boolean> {
  const indexPath = path.join(distDir, 'index.html');
  let html: string;
  try {
    html = await fs.readFile(indexPath, 'utf8');
  } catch {
    return false;
  }

  const seo = await resolveRouteSeo(req.path);
  const headTags = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="robots" content="${seo.robots}" />`,
    `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    `<meta property="og:type" content="${seo.ogType}" />`,
    `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
    ...seo.jsonLd.map(
      (doc) => `<script type="application/ld+json">${JSON.stringify(doc)}</script>`,
    ),
  ].join('\n    ');

  const injected = html
    .replace(/<title>.*?<\/title>/is, '')
    .replace('</head>', `    ${headTags}\n  </head>`);

  res.type('text/html').send(injected);
  return true;
}

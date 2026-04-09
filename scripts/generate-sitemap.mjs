import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SITE_URL } from '../src/seo/siteConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const appFile = path.join(rootDir, 'src', 'App.jsx');
const coursesFile = path.join(rootDir, 'src', 'components', 'Courses.jsx');
const sitemapFile = path.join(rootDir, 'public', 'sitemap.xml');

const routeMeta = new Map([
  ['/', { changefreq: 'weekly', priority: '1.0' }],
  ['/courses', { changefreq: 'weekly', priority: '0.9' }],
  ['/analysis', { changefreq: 'weekly', priority: '0.8' }],
  ['/puzzles', { changefreq: 'daily', priority: '0.8' }],
  ['/practice', { changefreq: 'weekly', priority: '0.8' }],
  ['/about', { changefreq: 'monthly', priority: '0.6' }],
  ['/donate', { changefreq: 'monthly', priority: '0.5' }],
  ['/feedback', { changefreq: 'yearly', priority: '0.4' }],
  ['/privacy', { changefreq: 'yearly', priority: '0.3' }],
  ['/terms', { changefreq: 'yearly', priority: '0.3' }],
]);

const defaultMeta = { changefreq: 'monthly', priority: '0.5' };
const courseMeta = { changefreq: 'monthly', priority: '0.75' };

const normalizePath = (pathname) => {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
};

const toAbsoluteUrl = (pathname) => (
  pathname === '/'
    ? `${SITE_URL}/`
    : `${SITE_URL}${pathname}`
);

const extractPaths = (source, pattern) => (
  [...source.matchAll(pattern)]
    .map((match) => normalizePath(match[1]))
    .filter(Boolean)
);

const getRouteMeta = (pathname) => {
  if (pathname.startsWith('/course/')) {
    return courseMeta;
  }

  return routeMeta.get(pathname) || defaultMeta;
};

const buildUrlEntry = (pathname) => {
  const { changefreq, priority } = getRouteMeta(pathname);

  return [
    '  <url>',
    `    <loc>${toAbsoluteUrl(pathname)}</loc>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n');
};

const [appSource, coursesSource] = await Promise.all([
  fs.readFile(appFile, 'utf8'),
  fs.readFile(coursesFile, 'utf8'),
]);

const staticRoutes = extractPaths(appSource, /<Route\s+path="([^"]+)"/g)
  .filter((pathname) => !pathname.includes(':'));

const courseRoutes = extractPaths(coursesSource, /to:\s*"([^"]+)"/g)
  .filter((pathname) => pathname.startsWith('/course/'));

const orderedRoutes = [...new Set([...staticRoutes, ...courseRoutes])];

if (orderedRoutes.length === 0) {
  throw new Error('No sitemap routes were discovered.');
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...orderedRoutes.map(buildUrlEntry),
  '</urlset>',
  '',
].join('\n');

await fs.writeFile(sitemapFile, xml, 'utf8');

console.log(`Generated sitemap with ${orderedRoutes.length} URLs at ${sitemapFile}`);

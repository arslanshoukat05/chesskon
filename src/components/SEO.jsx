import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const SITE_NAME = 'ChessKon';
const SITE_URL = 'https://chesskon.com';
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const DEFAULT_TITLE = 'Free Chess Opening Trainer, Puzzles & Analysis';
const DEFAULT_DESCRIPTION = 'ChessKon is a free chess training platform with interactive opening courses, Stockfish 18 game analysis, daily puzzles, and puzzle practice with no paywall.';
const DEFAULT_KEYWORDS = 'ChessKon, chesskon, Chess Kon, chess openings, chess opening trainer, free chess trainer, chess analysis, Stockfish 18, chess puzzles, free chess courses';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.svg`;

const normalizePath = (pathname = '/') => {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
};

const toAbsoluteUrl = (pathname = '/') => `${SITE_URL}${normalizePath(pathname)}`;

const normalizeStructuredData = (structuredData) => {
  if (!structuredData) return [];

  const items = Array.isArray(structuredData) ? structuredData : [structuredData];
  return items.filter(Boolean).map((item) => (
    item['@context']
      ? item
      : { '@context': 'https://schema.org', ...item }
  ));
};

const SEO = ({
  title,
  description,
  keywords,
  canonicalPath,
  image = DEFAULT_IMAGE,
  type = 'website',
  robots = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1',
  structuredData,
}) => {
  const location = useLocation();
  const currentPath = canonicalPath || location.pathname || '/';
  const pageUrl = toAbsoluteUrl(currentPath);
  const metaTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | ${DEFAULT_TITLE}`;
  const metaDescription = description || DEFAULT_DESCRIPTION;
  const metaKeywords = keywords || DEFAULT_KEYWORDS;
  const baseSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE_NAME,
      alternateName: 'Chesskon',
      url: SITE_URL,
      logo: `${SITE_URL}/favicon.svg`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: 'Chesskon',
      description: DEFAULT_DESCRIPTION,
      publisher: {
        '@id': ORGANIZATION_ID,
      },
      inLanguage: 'en',
    },
  ];
  const pageSchema = currentPath === '/'
    ? null
    : {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: metaTitle,
        url: pageUrl,
        description: metaDescription,
        isPartOf: {
          '@id': WEBSITE_ID,
        },
        about: {
          '@id': ORGANIZATION_ID,
        },
        inLanguage: 'en',
      };
  const schemaItems = [...baseSchemas, pageSchema, ...normalizeStructuredData(structuredData)].filter(Boolean);

  return (
    <Helmet prioritizeSeoTags>
      <html lang="en" />
      <title>{metaTitle}</title>
      <link rel="canonical" href={pageUrl} />
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      <meta name="robots" content={robots} />
      <meta name="author" content={SITE_NAME} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={metaTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={`${SITE_NAME} preview`} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={metaTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={image} />
      {schemaItems.map((schema, index) => (
        <script key={`ld-json-${index}`} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

export default SEO;

import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import {
  BRAND_DESCRIPTION,
  DEFAULT_IMAGE,
  DEFAULT_KEYWORDS,
  HOMEPAGE_DESCRIPTION,
  HOMEPAGE_TITLE,
  SITE_NAME,
  SITE_URL,
  normalizePath,
  toAbsoluteUrl,
} from '../seo/siteConfig';

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const normalizeStructuredData = (structuredData) => {
  if (!structuredData) return [];

  const items = Array.isArray(structuredData) ? structuredData : [structuredData];
  return items.filter(Boolean).map((item) => (
    item['@context']
      ? item
      : { '@context': 'https://schema.org', ...item }
  ));
};

const hasBrandName = (value = '') => /chess\s?kon/i.test(value);

const buildDefaultSchemas = (pageUrl, metaTitle, metaDescription, image) => ([
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: 'ChessKon',
    url: SITE_URL,
    description: BRAND_DESCRIPTION,
    logo: `${SITE_URL}/favicon.svg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: 'ChessKon',
    description: BRAND_DESCRIPTION,
    publisher: {
      '@id': ORGANIZATION_ID,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/courses?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
    inLanguage: 'en',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${pageUrl}#webpage`,
    name: metaTitle,
    url: pageUrl,
    description: metaDescription,
    isPartOf: {
      '@id': WEBSITE_ID,
    },
    about: {
      '@id': ORGANIZATION_ID,
    },
    primaryImageOfPage: image,
    inLanguage: 'en',
  },
]);

const SEO = ({
  title,
  absoluteTitle,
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
  const normalizedPath = normalizePath(currentPath);
  const pageUrl = toAbsoluteUrl(normalizedPath);
  const isHomepage = normalizedPath === '/';
  const metaTitle = absoluteTitle || (title ? (hasBrandName(title) ? title : `${title} | ${SITE_NAME}`) : HOMEPAGE_TITLE);
  const metaDescription = description || (isHomepage ? HOMEPAGE_DESCRIPTION : BRAND_DESCRIPTION);
  const metaKeywords = keywords || DEFAULT_KEYWORDS;
  const schemaItems = [
    ...buildDefaultSchemas(pageUrl, metaTitle, metaDescription, image),
    ...normalizeStructuredData(structuredData),
  ];

  return (
    <Helmet prioritizeSeoTags>
      <html lang="en" />
      <title>{metaTitle}</title>
      <link rel="canonical" href={pageUrl} />
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      <meta name="robots" content={robots} />
      <meta name="author" content={SITE_NAME} />
      <meta name="application-name" content={SITE_NAME} />
      <meta name="theme-color" content="#0f1115" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_US" />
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

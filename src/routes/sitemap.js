import express from 'express';
import HomePage from '../model/homePageModel.js';
import ServicePage from '../model/servicePageModel.js';
import Article from '../model/articleModel.js';

const router = express.Router();

const getBaseUrl = () =>
  ('https://phozt.com').replace(/\/$/, '');

const escapeXml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const normalizePath = (path = '/') => {
  const cleanPath = `/${String(path).replace(/^\/+/, '')}`;
  return cleanPath === '/undefined' || cleanPath === '/null' ? '/' : cleanPath;
};

const getDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
};

const collectVendorRoutes = (pages, prefix) => {
  const slugs = new Set();

  pages.forEach((page) => {
    page.otherVendors?.forEach((section) => {
      section.vendors?.forEach((vendor) => {
        if (vendor?.vendorSlug) slugs.add(vendor.vendorSlug);
      });
    });
  });

  return [...slugs].map((slug) => ({
    url: normalizePath(`${prefix}/${slug}`),
    changeFrequency: 'weekly',
    priority: '0.7',
  }));
};

router.get('/sitemap', async (req, res) => {
  try {
    const baseUrl = getBaseUrl();

    const [homePages, servicePages, articles] = await Promise.all([
      HomePage.find(
        { 'basicInfo.status': 'Published' },
        {
          'basicInfo.slugUrl': 1,
          'otherVendors.vendors.vendorSlug': 1,
          updatedAt: 1,
          contentLastUpdated: 1,
        },
      ).lean(),
      ServicePage.find(
        { 'basicInfo.status': 'Published' },
        {
          'basicInfo.slugUrl': 1,
          'otherVendors.vendors.vendorSlug': 1,
          updatedAt: 1,
          contentLastUpdated: 1,
        },
      ).lean(),
      Article.find(
        { status: 'published' },
        {
          _id: 1,
          updatedAt: 1,
        },
      ).lean(),
    ]);

    const staticRoutes = [
      { url: '/', changeFrequency: 'daily', priority: '1.0' },
      { url: '/about-us', changeFrequency: 'monthly', priority: '0.6' },
    ];

    const homeRoutes = homePages
      .filter((page) => page.basicInfo?.slugUrl)
      .map((page) => ({
        url: normalizePath(page.basicInfo.slugUrl),
        lastModified: getDate(page.contentLastUpdated || page.updatedAt),
        changeFrequency: 'weekly',
        priority: '0.8',
      }));

    const serviceRoutes = servicePages
      .filter((page) => page.basicInfo?.slugUrl)
      .map((page) => ({
        url: normalizePath(page.basicInfo.slugUrl),
        lastModified: getDate(page.contentLastUpdated || page.updatedAt),
        changeFrequency: 'weekly',
        priority: '0.8',
      }));

    const articleRoutes = articles.map((article) => ({
      url: normalizePath(`/article/${article._id}`),
      lastModified: getDate(article.updatedAt),
      changeFrequency: 'weekly',
      priority: '0.6',
    }));

    const allRoutes = [
      ...staticRoutes,
      ...homeRoutes,
      ...serviceRoutes,
      ...collectVendorRoutes(homePages, '/vendor'),
      ...collectVendorRoutes(servicePages, '/service/vendor'),
      ...articleRoutes,
    ];

    const seen = new Set();
    const uniqueRoutes = allRoutes.filter((route) => {
      if (!route.url || seen.has(route.url)) return false;
      seen.add(route.url);
      return true;
    });

     res.status(200).json({
      success: true,
      data: uniqueRoutes,
    });
  } catch (error) {
    console.error('Sitemap generation error:', error);
    res.status(500).type('text/plain').send('Error generating sitemap');
  }
});

export default router;

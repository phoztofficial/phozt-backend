// [SERVER] scripts/bulkCreateSubServicesFromPackages.js
//
// ONE-TIME SCRIPT — run manually, not part of the app's normal startup.
//
// Walks every ServicePage document, and for each entry in its
// `packages` array, creates a matching SubService "stub" so that
// "Explore Packages" (linkedSlugUrl) leads to a real PackageDetailPage
// instead of the generic fallback.
//
// What gets copied over from the package (title/description/etc.) —
// everything else (gallery, pricingPackages, internalLinks,
// detailReviews, articles, faqs, content) is left EMPTY for the admin
// to fill in via the admin panel afterward, since none of that exists
// on the package card itself.
//
// SAFE TO RE-RUN: any package whose linkedSlugUrl already matches an
// existing SubService is skipped, so running this twice won't create
// duplicates.
//
// New SubServices are created with basicInfo.status = "Draft" (the
// model default) so nothing goes live until an admin reviews and
// publishes it.
//
// USAGE:
//   node scripts/bulkCreateSubServicesFromPackages.js
//
// Adjust MONGODB_URI below if your project uses a different env var
// name or a shared db.js connector — check how your server normally
// connects (e.g. config/db.js) and swap this out to match if needed.

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ServicePage from '../model/servicePageModel.js';
import SubService from '../model/subServiceModel.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

function slugify(text = '') {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Ensures a slug is unique among existing SubService documents by
 * appending -2, -3, etc. if there's a collision. Checks against the
 * running `usedSlugs` set (built up as we go this run) as well as
 * the database, so two packages in this same run that slugify to
 * the same value don't collide with each other either.
 */
async function getUniqueSlug(baseSlug, usedSlugs) {
  let candidate = baseSlug;
  let suffix = 2;

  while (
    usedSlugs.has(candidate) ||
    (await SubService.exists({ 'basicInfo.slugUrl': candidate }))
  ) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  usedSlugs.add(candidate);
  return candidate;
}

async function run() {
  if (!MONGODB_URI) {
    console.error(
      'No MONGODB_URI (or MONGO_URI) found in environment. Set it before running this script.'
    );
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB.');

  const servicePages = await ServicePage.find({});
  console.log(`Found ${servicePages.length} service page(s).`);

  const usedSlugs = new Set();
  let created = 0;
  let skippedExisting = 0;
  let skippedNoTitle = 0;

  for (const servicePage of servicePages) {
    if (!Array.isArray(servicePage.packages) || servicePage.packages.length === 0) {
      continue;
    }

    console.log(
      `\n--- ${servicePage.basicInfo?.pageTitle || servicePage.basicInfo?.slugUrl} (${servicePage.packages.length} package(s)) ---`
    );

    let servicePageChanged = false;

    for (const pkg of servicePage.packages) {
      if (!pkg.title || !pkg.title.trim()) {
        console.warn('  Skipping a package with no title.');
        skippedNoTitle += 1;
        continue;
      }

      // If this package already has a linkedSlugUrl AND a SubService
      // exists for it, nothing to do.
      if (pkg.linkedSlugUrl) {
        const existing = await SubService.findOne({
          'basicInfo.slugUrl': pkg.linkedSlugUrl,
        });

        if (existing) {
          console.log(`  Skipping "${pkg.title}" — already linked to existing SubService.`);
          skippedExisting += 1;
          continue;
        }
      }

      const baseSlug = slugify(pkg.title);
      const slug = await getUniqueSlug(baseSlug, usedSlugs);

      const subService = new SubService({
        title: pkg.title,
        description: pkg.description || '',
        category: pkg.category || servicePage.basicInfo?.pageTitle || '',
        eventCount: pkg.eventsCount || '',
        duration: pkg.durationRange || '',
        startingPrice: pkg.startingPrice || '',
        includedServices: Array.isArray(pkg.includedServices) ? pkg.includedServices : [],
        rating: {
          value: pkg.rating || 0,
          reviews: pkg.reviewCount || 0,
        },
        buttonTitle: pkg.buttonOneText || 'Explore Packages',
        active: true,
        basicInfo: {
          pageTitle: pkg.title,
          slugUrl: slug,
          status: 'Draft', // admin reviews + publishes manually
        },
        // gallery, content, seo, internalLinks, pricingPackages,
        // detailReviews, articles, faqs all left at their schema
        // defaults (empty) — nothing to copy from the package card.
      });

      await subService.save();
      created += 1;

      console.log(`  Created SubService "${pkg.title}" -> slug "${slug}"`);

      // Point the package's linkedSlugUrl at the new SubService, and
      // add it to selectedServices too so it also shows up as a
      // linked subservice on the parent page.
      pkg.linkedSlugUrl = slug;

      if (!servicePage.selectedServices) {
        servicePage.selectedServices = [];
      }
      servicePage.selectedServices.push(subService._id);

      servicePageChanged = true;
    }

    if (servicePageChanged) {
      await servicePage.save();
      console.log(`  Updated ServicePage with new linkedSlugUrl(s) + selectedServices.`);
    }
  }

  console.log('\n=== DONE ===');
  console.log(`Created:           ${created}`);
  console.log(`Skipped (existing):${skippedExisting}`);
  console.log(`Skipped (no title):${skippedNoTitle}`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Script failed:', err);
  process.exit(1);
});
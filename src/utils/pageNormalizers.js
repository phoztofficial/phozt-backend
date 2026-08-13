// [SERVER] src/utils/pageNormalizers.js

import sanitizeHtml from "sanitize-html";

// ============================================================
// NUMBER HELPERS
// ============================================================

export const clampNumber = (
  value,
  min,
  max,
  fallback = null
) => {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return fallback;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(Math.max(number, min), max);
};

// ============================================================
// HTML
// ============================================================

export const cleanHtml = (html) =>
  sanitizeHtml(html || "", {
    allowedTags: [
      "p",
      "h2",
      "strong",
      "em",
      "ul",
      "ol",
      "li",
      "br",
    ],
    allowedAttributes: {},
  });

// ============================================================
// FAQS
// ============================================================

export const normalizeFaqs = (faqs = []) =>
  Array.isArray(faqs)
    ? faqs
        .map((faq, index) => ({
          question:
            faq?.question?.trim() || "",

          answer:
            faq?.answer?.trim() || "",

          display:
            faq?.display !== undefined
              ? Boolean(faq.display)
              : true,

          sortOrder: Number.isFinite(
            Number(faq?.sortOrder)
          )
            ? Number(faq.sortOrder)
            : index,
        }))
        .filter(
          (faq) =>
            faq.question &&
            faq.answer
        )
        .sort(
          (a, b) =>
            a.sortOrder -
            b.sortOrder
        )
    : [];

// ============================================================
// RATING SCHEMA
// ============================================================

export const normalizeRatingSchema = (
  ratingSchema = {},
  defaults = {}
) => ({
  enabled:
    ratingSchema?.enabled !== undefined
      ? Boolean(
          ratingSchema.enabled
        )
      : true,

  schemaType:
    ratingSchema?.schemaType ||
    defaults.schemaType ||
    "Service",

  itemName:
    ratingSchema?.itemName?.trim() ||
    defaults.itemName ||
    "",

  description:
    ratingSchema?.description?.trim() ||
    defaults.description ||
    "",

  ratingValue: clampNumber(
    ratingSchema?.ratingValue,
    1,
    5,
    null
  ),

  reviewCount: clampNumber(
    ratingSchema?.reviewCount,
    0,
    Number.MAX_SAFE_INTEGER,
    null
  ),

  bestRating: clampNumber(
    ratingSchema?.bestRating,
    1,
    5,
    5
  ),

  worstRating: clampNumber(
    ratingSchema?.worstRating,
    1,
    5,
    1
  ),
});

// ============================================================
// PRICING PACKAGES
// ============================================================

export const normalizePricingPackages = (
  pricingPackages = {}
) => ({
  sectionTitle:
    pricingPackages?.sectionTitle?.trim() ||
    "",

  description:
    pricingPackages?.description?.trim() ||
    "",

  packages: Array.isArray(
    pricingPackages?.packages
  )
    ? pricingPackages.packages
        .map((pkg) => ({
          title:
            pkg?.title?.trim() || "",

          subtitle:
            pkg?.subtitle?.trim() || "",

          priceRange:
            pkg?.priceRange?.trim() || "",

          buttonText:
            pkg?.buttonText?.trim() ||
            "BOOK NOW",

          rows: Array.isArray(
            pkg?.rows
          )
            ? pkg.rows
                .map((row) => ({
                  label:
                    row?.label?.trim() ||
                    "",

                  values:
                    Array.isArray(
                      row?.values
                    )
                      ? row.values
                          .map(
                            (value) =>
                              value
                                ?.toString()
                                .trim()
                          )
                          .filter(
                            Boolean
                          )
                      : [],
                }))
                .filter(
                  (row) =>
                    row.label ||
                    row.values.length >
                      0
                )
            : [],
        }))
        .filter(
          (pkg) =>
            pkg.title ||
            pkg.subtitle ||
            pkg.priceRange ||
            pkg.rows.length > 0
        )
    : [],
});

// ============================================================
// CITY LINK NORMALIZER
//
// Used by:
//
// 1. servicePage.mainLinks
//    -> URL field name: `slugUrl`
//
// 2. packages[].cityLinks
//    -> URL field name: `linkedSlugUrl`
//
// Structure:
//
// {
//   cityId: "...",
//   [urlField]: "/some-page"
// }
//
// IMPORTANT:
// Each caller passes its own `urlField` name so this
// function reads AND writes the correct key for that
// use case. Do not hardcode a single field name here —
// mainLinks and packages[].cityLinks use different keys
// on purpose (see schema comments in servicePageModel.js).
// ============================================================

const normalizeCityLinkList = (
  links = [],
  urlField = "slugUrl"
) =>
  Array.isArray(links)
    ? links
        .map((link) => ({
          cityId:
            link?.cityId
              ?.toString()
              .trim() || "",

          [urlField]:
            link?.[urlField]
              ?.toString()
              .trim()
              .replace(
                /^\/+/,
                ""
              ) || "",
        }))
        .filter(
          (link) =>
            link.cityId &&
            link[urlField]
        )
    : [];

// ============================================================
// MAIN LINKS
// ============================================================

export const normalizeMainLinks = (
  mainLinks = []
) => {
  return normalizeCityLinkList(
    mainLinks,
    "slugUrl"
  );
};

// ============================================================
// SERVICE PACKAGES
// ============================================================

export const normalizePackages = (
  packages = []
) =>
  Array.isArray(packages)
    ? packages
        .map((pkg) => ({
          category:
            pkg?.category?.trim() ||
            "",

          icon:
            pkg?.icon?.trim() || "",

          title:
            pkg?.title?.trim() || "",

          description:
            pkg?.description?.trim() ||
            "",

          eventsCount:
            pkg?.eventsCount
              ?.toString()
              .trim() || "",

          durationRange:
            pkg?.durationRange
              ?.toString()
              .trim() || "",

          startingPrice:
            pkg?.startingPrice
              ?.toString()
              .trim() || "",

          includedServices:
            Array.isArray(
              pkg?.includedServices
            )
              ? pkg.includedServices
                  .map((service) =>
                    service
                      ?.toString()
                      .trim()
                  )
                  .filter(Boolean)
              : [],

          rating: clampNumber(
            pkg?.rating,
            0,
            5,
            0
          ),

          reviewCount: clampNumber(
            pkg?.reviewCount,
            0,
            Number.MAX_SAFE_INTEGER,
            0
          ),

          buttonOneText:
            pkg?.buttonOneText?.trim() ||
            "Explore Packages",

          buttonTwoText:
            pkg?.buttonTwoText?.trim() ||
            "Get Free Quote",

          whatsapp:
            pkg?.whatsapp !== undefined
              ? Boolean(pkg.whatsapp)
              : true,

          // Default package URL
          linkedSlugUrl:
            pkg?.linkedSlugUrl
              ?.toString()
              .trim() || "",

          // Per-city package URLs
          cityLinks:
            normalizeCityLinkList(
              pkg?.cityLinks,
              "linkedSlugUrl"
            ),
        }))
        .filter(
          (pkg) =>
            pkg.title &&
            pkg.category
        )
    : [];

// ============================================================
// SERVICES
// ============================================================

export const normalizeServices = (
  services = []
) =>
  Array.isArray(services)
    ? services
        .map((service) =>
          typeof service === "string"
            ? service.trim()
            : service
        )
        .filter(Boolean)
    : [];
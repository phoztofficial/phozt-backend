// [SERVER] src/controller/pages/subServiceController.js

import SubService from "../../model/subServiceModel.js";
import { uploadImageToCloudinary } from "../../config/cloudinaryUpload.js";
import {
  cleanHtml,
  normalizeFaqs,
  normalizeRatingSchema,
  normalizePricingPackages,
} from "../../utils/pageNormalizers.js";

/**
 * Groups an array of multer files (from upload.any()) by fieldname.
 * e.g. [{fieldname:'gallery_image0',...}, {fieldname:'bannerImage',...}]
 * becomes { gallery_image0: [file], bannerImage: [file] }
 */
const filesByField = (files = []) => {
  const map = {};
  files.forEach((f) => {
    if (!map[f.fieldname]) map[f.fieldname] = [];
    map[f.fieldname].push(f);
  });
  return map;
};

/**
 * Normalizes a raw reviews array (from the admin panel's Reviews tab,
 * ServiceReviews.jsx) into the shape the SubService schema's `reviews`
 * field expects — including `pageLocation` ('home' | 'service' | 'city'
 * | 'subservice'), which previously got dropped because this controller
 * only ever read/wrote the old `detailReviews` field.
 */
const normalizeReviews = (rawReviews) => {
  if (!Array.isArray(rawReviews)) return [];

  const VALID_LOCATIONS = ["home", "service", "city", "subservice"];

  return rawReviews.map((r) => ({
    reviewerName: r?.reviewerName?.trim() || "",
    reviewerContent: r?.reviewerContent?.trim() || "",
    rating: Number(r?.rating) || 5,
    pageLocation: VALID_LOCATIONS.includes(r?.pageLocation)
      ? r.pageLocation
      : "home",
    display: r?.display ?? true,
  }));
};

/**
 * Builds the final, ordered gallery.images[] array for a Sub Service.
 *
 * PREFERRED PATH — ordered manifest (gallery.order):
 * The admin form (AddNewSubServicePage.jsx) sends `gallery.order`, an
 * array walked in display order. Each entry is either:
 *   { type: "existing", url, caption }
 *     — an image that wasn't touched, kept as-is
 *   { type: "new", fieldName, caption, replacesUrl }
 *     — a brand-new upload OR a replacement for an existing image;
 *       `fieldName` points at the matching file in the multipart
 *       request (e.g. "gallery_image0"), which gets uploaded to
 *       Cloudinary here and substituted into this exact slot.
 * Walking this array in order — rather than concatenating "existing"
 * and "new" groups separately — is what makes drag-reorder and
 * in-place image replacement actually persist correctly.
 *
 * `replacesUrl`, when present, is the Cloudinary URL this new image
 * is replacing. No Cloudinary-delete utility is wired up in
 * cloudinaryUpload.js yet, so the old asset is left in place (orphaned)
 * rather than deleted — add a deleteImageFromCloudinary helper there
 * and call it here if stale-asset cleanup is wanted.
 *
 * LEGACY FALLBACK — no gallery.order present:
 * Older callers may still send `gallery.images` (existing URLs only)
 * with new files appended positionally as gallery_image0, 1, 2, ...
 * That shape can't express reordering/replacement, so it's kept only
 * for backwards compatibility.
 */
const buildGalleryImages = async (galleryPayload, grouped, body) => {
  if (!galleryPayload) return null;

  if (Array.isArray(galleryPayload.order)) {
    const images = [];

    for (const entry of galleryPayload.order) {
      if (!entry) continue;

      if (entry.type === "existing" && entry.url) {
        images.push({ url: entry.url, caption: entry.caption || "" });
        continue;
      }

      if (entry.type === "new" && entry.fieldName) {
        const file = grouped[entry.fieldName]?.[0];
        if (!file) continue; // file missing from request — skip this slot

        const result = await uploadImageToCloudinary(
          file.buffer,
          "subservice/gallery"
        );

        images.push({ url: result.secure_url, caption: entry.caption || "" });
      }
    }

    return images;
  }

  // ---- legacy fallback (no ordered manifest sent) ----
  const existingGalleryUrls = Array.isArray(galleryPayload.images)
    ? galleryPayload.images.filter((img) => img?.url?.startsWith("http"))
    : [];

  const uploadedGalleryImages = [];
  let i = 0;
  while (grouped[`gallery_image${i}`]?.[0]) {
    const result = await uploadImageToCloudinary(
      grouped[`gallery_image${i}`][0].buffer,
      "subservice/gallery"
    );
    uploadedGalleryImages.push({
      url: result.secure_url,
      caption: body?.[`gallery_caption${i}`] || "",
    });
    i++;
  }

  return [...existingGalleryUrls, ...uploadedGalleryImages];
};

/**
 * Safely extracts and normalizes incoming CARD payload fields
 * regardless of whether they arrive as JSON or FormData.
 * (unchanged from existing behavior)
 */
const extractSubServiceFields = (body) => {
  const source = typeof body.data === "string" ? JSON.parse(body.data) : body;

  const stats = source.stats || {
    events: source.events || source.eventCount || "",
    duration: source.duration || "",
    price: source.price || source.startingPrice || "",
  };

  let includedServices = source.includedServices || [];
  if (typeof includedServices === "string") {
    try {
      const parsed = JSON.parse(includedServices);
      includedServices = Array.isArray(parsed) ? parsed : [];
    } catch {
      includedServices = includedServices
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  let rating = source.rating || {};
  if (typeof rating === "string") {
    try {
      rating = JSON.parse(rating);
    } catch {
      rating = {};
    }
  }

  const ratingValue =
    Number(
      rating.value ??
        source["rating[value]"] ??
        source.ratingValue ??
        source.rating
    ) || 0;

  const ratingReviews =
    Number(
      rating.reviews ??
        source["rating[reviews]"] ??
        source.reviewsCount ??
        source.reviews
    ) || 0;

  let buttons = source.buttons || {};
  if (typeof buttons === "string") {
    try {
      buttons = JSON.parse(buttons);
    } catch {
      buttons = {};
    }
  }

  const extracted = {
  title: source.title,
  description: source.description || "",
    category: source.category || "",
    eventCount: stats.events || "",
    duration: stats.duration || "",
    startingPrice: stats.price || "",
    includedServices,
    rating: {
      value: ratingValue,
      reviews: ratingReviews,
    },
    buttonTitle: buttons.packageText || source.buttonTitle || "Explore Packages",
    buttonUrl: buttons.quoteText || source.buttonUrl || "",
    active: source.active ?? true,
  };

  if (source.image) {
    extracted.image = source.image;
  }

  return extracted;
};

/**
 * Extracts the detail-page fields (basicInfo, content, seo,
 * internalLinks, pricingPackages, reviews, articles, faqs,
 * ratingSchema, gallery) from the same JSON/FormData payload.
 *
 * FIX: now reads `source.reviews` — the field name the admin form
 * (AddNewSubServicePage.jsx) actually sends — with a fallback to the
 * legacy `source.detailReviews` for any older/other callers that may
 * still be sending the old field name.
 */
const extractSubServicePageFields = (body) => {
  const source = typeof body.data === "string" ? JSON.parse(body.data) : body;
  return {
    basicInfo: source.basicInfo,
    content: source.content,
    seo: source.seo,
    internalLinks: source.internalLinks,
    pricingPackages: source.pricingPackages,
    reviews: source.reviews ?? source.detailReviews,
    articles: source.articles,
    faqs: source.faqs,
    ratingSchema: source.ratingSchema,
    gallery: source.gallery,
  };
};

/**
 * Create Sub Service
 */
export const createSubService = async (req, res) => {
  try {
    const parsedData = extractSubServiceFields(req.body);
    const pageData = extractSubServicePageFields(req.body);

    const grouped = filesByField(req.files);

    let image = parsedData.image || "";

    if (grouped.image?.[0]) {
      const result = await uploadImageToCloudinary(
        grouped.image[0].buffer,
        "subservice/card"
      );

      image = result.secure_url;
    }

    const galleryImages = await buildGalleryImages(pageData.gallery, grouped, req.body);

    const subService = await SubService.create({
      ...parsedData,
      image,

      // Detail page data
      basicInfo: pageData.basicInfo || {},
      content: pageData.content || {},
      seo: pageData.seo || {},
      internalLinks: pageData.internalLinks || {},
      pricingPackages: pageData.pricingPackages || [],
      reviews: normalizeReviews(pageData.reviews),
      articles: Array.isArray(pageData.articles)
        ? pageData.articles.map((article) =>
            typeof article === "object"
              ? article._id
              : article
          )
        : [],
      faqs: pageData.faqs || [],
      ratingSchema: pageData.ratingSchema || {},
      gallery: {
        sectionTitle: pageData.gallery?.sectionTitle?.trim() || "Gallery",
        images: galleryImages || [],
      },
    });

    return res.status(201).json({
      success: true,
      message: "Sub Service created successfully",
      data: subService,
    });
  } catch (error) {
    console.error("Create Sub Service Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const getAllSubServices = async (req, res) => {
  try {
   const subServices = await SubService.find()
  .sort({ createdAt: -1 });

    return res.json({
      success: true,
      data: subServices,
    });
  } catch (error) {
    console.error("Get All Sub Services Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getSubServicesByNavigation = async (req, res) => {
  try {
    const { navigationId } = req.params;

    const subServices = await SubService.find({
      navigationService: navigationId,
      active: true,
    }).sort({ createdAt: -1 });

    return res.json({
      success: true,
      data: subServices,
    });
  } catch (error) {
    console.error("Get Sub Services By Navigation Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get published sub-service page by slug (public detail-page fetch)
 */
export const getSubServiceBySlug = async (req, res) => {
  try {
    const { slugUrl } = req.params;

    const subService = await SubService.findOne({
      "basicInfo.slugUrl": slugUrl,
      "basicInfo.status": "Published",
    })
      .populate("navigationService")
      .populate("articles");

    if (!subService) {
      return res.status(404).json({
        success: false,
        message: `No published sub-service page found for slug "${slugUrl}"`,
      });
    }

    return res.status(200).json({
      success: true,
      data: subService,
    });
  } catch (error) {
    console.error("Get Sub Service By Slug Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get single sub-service by ID (admin edit fetch)
 */
export const getSubServiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const subService = await SubService.findById(id).populate("navigationService");

    if (!subService) {
      return res.status(404).json({
        success: false,
        message: "Sub service not found",
      });
    }

    return res.json({
      success: true,
      data: subService,
    });
  } catch (error) {
    console.error("Get Sub Service By Id Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Update Sub Service — merges card fields, detail-page fields, and
 * handles banner/gallery/card image uploads from upload.any().
 */
export const updateSubService = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await SubService.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Sub Service not found",
      });
    }

    const grouped = filesByField(req.files);

    // ---- card fields ----
    const parsedData = extractSubServiceFields(req.body);

    if (grouped.image?.[0]) {
      const result = await uploadImageToCloudinary(
        grouped.image[0].buffer,
        "subservice/card"
      );
      parsedData.image = result.secure_url;
    }

    Object.entries(parsedData).forEach(([key, value]) => {
      if (value !== undefined) existing[key] = value;
    });

    // ---- detail-page fields ----
    let pageData = extractSubServicePageFields(req.body);

    if (grouped.bannerImage?.[0]) {
      const result = await uploadImageToCloudinary(
        grouped.bannerImage[0].buffer,
        "subservice/banners"
      );
      pageData.basicInfo = { ...(pageData.basicInfo || {}), bannerImage: result.secure_url };
    }

    if (pageData.basicInfo) {
      // slug uniqueness check
      if (
        pageData.basicInfo.slugUrl &&
        pageData.basicInfo.slugUrl !== existing.basicInfo?.slugUrl
      ) {
        const clash = await SubService.findOne({
          "basicInfo.slugUrl": pageData.basicInfo.slugUrl,
          _id: { $ne: existing._id },
        });
        if (clash) {
          return res.status(400).json({
            success: false,
            message: "Slug URL already exists. Please use a unique slug.",
          });
        }
      }
      existing.basicInfo = { ...existing.basicInfo, ...pageData.basicInfo };
    }

    if (pageData.content) {
      existing.content = {
        ...existing.content,
        ...pageData.content,
        mainDescription: cleanHtml(
          pageData.content.mainDescription ?? existing.content?.mainDescription
        ),
      };
    }

    if (pageData.seo) {
      existing.seo = { ...existing.seo, ...pageData.seo };
    }

    if (pageData.internalLinks) {
      existing.internalLinks = {
        linkPairs: Array.isArray(pageData.internalLinks.linkPairs)
          ? pageData.internalLinks.linkPairs
              .map((pair) => ({
                blockName: pair.blockName?.trim() || "",
                linkUrl: pair.linkUrl?.trim() || "",
              }))
              .filter((pair) => pair.blockName && pair.linkUrl)
          : [],
      };
    }

    if (pageData.pricingPackages) {
      existing.pricingPackages = normalizePricingPackages(pageData.pricingPackages);
    }

    // FIX: was reading pageData.detailReviews (a field extractSubServicePageFields
    // no longer even returns) and writing to existing.detailReviews — the old
    // field the admin form doesn't send anymore. Now reads pageData.reviews
    // (normalized, with pageLocation preserved) and writes to existing.reviews,
    // matching the SubService schema's `reviews` field.
    if (pageData.reviews) {
      existing.reviews = normalizeReviews(pageData.reviews);
    }

    if (Array.isArray(pageData.articles)) {
      existing.articles = pageData.articles.map((a) =>
        typeof a === "object" ? a._id : a
      );
    }

    if (pageData.faqs) {
      existing.faqs = normalizeFaqs(pageData.faqs);
    }

    if (pageData.ratingSchema) {
      existing.ratingSchema = normalizeRatingSchema(pageData.ratingSchema, {
        itemName: existing.title,
        description: pageData.seo?.metaDescription || existing.basicInfo?.h1Description || "",
      });
    }

    // ---- gallery ----
    // Rebuilds gallery.images[] in display order from pageData.gallery.order
    // (see buildGalleryImages above). Runs whenever the client sent gallery
    // data at all, or sent gallery files without a `gallery` JSON block.
    const hasGalleryFiles = Object.keys(grouped).some((key) =>
      key.startsWith("gallery_image")
    );

    if (pageData.gallery || hasGalleryFiles) {
      const galleryImages = await buildGalleryImages(pageData.gallery, grouped, req.body);

      existing.gallery = {
        sectionTitle:
          pageData.gallery?.sectionTitle?.trim() ||
          existing.gallery?.sectionTitle ||
          "Gallery",
        images: galleryImages !== null ? galleryImages : existing.gallery?.images || [],
      };
    }

    const updated = await existing.save({ validateModifiedOnly: true });

    return res.json({
      success: true,
      message: "Sub Service updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update Sub Service Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteSubService = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await SubService.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Sub Service not found",
      });
    }

    return res.json({
      success: true,
      message: "Sub Service deleted successfully",
    });
  } catch (error) {
    console.error("Delete Sub Service Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
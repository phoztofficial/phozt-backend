// ============================================================
// FILE:
// src/controller/pages/servicePageController.js
// ============================================================

import mongoose from "mongoose";

import ServicePage from "../../model/servicePageModel.js";
import City from "../../model/cityModel.js";

import { uploadImageToCloudinary } from "../../config/cloudinaryUpload.js";

import {
  cleanHtml,
  normalizeFaqs,
  normalizeRatingSchema,
  normalizePricingPackages,
  normalizePackages,
  normalizeServices,
  normalizeMainLinks,
} from "../../utils/pageNormalizers.js";

// ============================================================
// CREATE SERVICE PAGE
// POST /api/servicepages
// ============================================================

export const createServicePage = async (req, res) => {
  try {
    console.log("=== CREATE SERVICE PAGE REQUEST START ===");

    // ----------------------------------------------------------
    // NORMALIZE FILES
    // ----------------------------------------------------------

    if (req.files && Array.isArray(req.files)) {
      const filesObj = {};

      req.files.forEach((file) => {
        if (!filesObj[file.fieldname]) {
          filesObj[file.fieldname] = [];
        }

        filesObj[file.fieldname].push(file);
      });

      req.files = filesObj;
    }

    // ----------------------------------------------------------
    // PARSE DATA
    // ----------------------------------------------------------

    let data;

    if (req.body && req.body.data) {
      try {
        data = JSON.parse(req.body.data);
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: "Invalid JSON data in form data",
        });
      }
    } else if (
      req.body &&
      (req.body.basicInfo || req.body.pageTitle)
    ) {
      data = req.body;
    } else {
      return res.status(400).json({
        success: false,
        message: "No data provided",
      });
    }

    // ----------------------------------------------------------
    // DESTRUCTURE
    // ----------------------------------------------------------

    const {
      basicInfo = {},
      content = {},
      gallery = {},
      seo = {},
      internalLinks = {},
      mainLinks = [],
      services = [],
      selectedServices = [],
      otherVendors = [],
      reviews = [],
      topSearches = [],
      faqs = [],
      ratingSchema = {},
      pricingPackages = {},
      packages = [],
      eventPackages = {},
      packagesSectionTitle = "",
      packagesSectionDescription = "",
    } = data;

    // ----------------------------------------------------------
    // BANNER IMAGE
    // ----------------------------------------------------------

    let bannerImageUrl = basicInfo?.bannerImage || "";

    if (req.files?.bannerImage) {
      const bannerFile = Array.isArray(req.files.bannerImage)
        ? req.files.bannerImage[0]
        : req.files.bannerImage;

      if (bannerFile) {
        try {
          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            "servicepage/banners"
          );

          bannerImageUrl = result.secure_url;
        } catch (error) {
          console.error("Banner upload error:", error);

          return res.status(400).json({
            success: false,
            message: "Failed to upload banner image",
          });
        }
      }
    }

    // ----------------------------------------------------------
    // CONTENT
    // ----------------------------------------------------------

    let processedContent = {
      mainHeading: "",
      mainTitle: "",
      mainDescription: "",
      subDescription: "",
      sections: [],
    };

    if (content) {
      processedContent = {
        mainHeading: content?.mainHeading?.trim() || "",
        mainTitle: content?.mainTitle?.trim() || "",
        mainDescription: cleanHtml(
          content?.mainDescription || ""
        ),
        subDescription:
          content?.subDescription?.trim() || "",
        sections: [],
      };

      if (Array.isArray(content?.sections)) {
        for (const section of content.sections) {
          const processedSection = {
            heading: section?.heading?.trim() || "",
            paragraph: cleanHtml(
              section?.paragraph || ""
            ),
            points: Array.isArray(section?.points)
              ? section.points
                  .map((p) => p?.trim())
                  .filter(Boolean)
              : [],
          };

          if (
            processedSection.heading ||
            processedSection.paragraph ||
            processedSection.points.length > 0
          ) {
            processedContent.sections.push(
              processedSection
            );
          }
        }
      }
    }

    // ----------------------------------------------------------
    // GALLERY
    // ----------------------------------------------------------

    const existingGalleryImages = Array.isArray(
      gallery?.images
    )
      ? gallery.images
          .filter((img) => img?.url)
          .map((img) => ({
            url: String(img.url).trim(),
            caption:
              img?.caption?.trim() || "",
          }))
      : [];

    const uploadedGalleryImages = [];

    let galleryIndex = 0;

    while (true) {
      const fileKey = `galleryImage${galleryIndex}`;

      if (!req.files?.[fileKey]) {
        break;
      }

      const file = Array.isArray(
        req.files[fileKey]
      )
        ? req.files[fileKey][0]
        : req.files[fileKey];

      if (file) {
        try {
          const result =
            await uploadImageToCloudinary(
              file.buffer,
              "servicepage/gallery"
            );

          uploadedGalleryImages.push({
            url: result.secure_url,
            caption:
              req.body?.[
                `galleryCaption${galleryIndex}`
              ] || "",
          });
        } catch (error) {
          console.error(
            `Gallery upload error ${galleryIndex}:`,
            error
          );
        }
      }

      galleryIndex++;
    }


    // ----------------------------------------------------------
    // OTHER VENDORS
    // ----------------------------------------------------------

    const processedOtherVendors = [];

    if (Array.isArray(otherVendors)) {
      for (
        let sectionIndex = 0;
        sectionIndex < otherVendors.length;
        sectionIndex++
      ) {
        const section =
          otherVendors[sectionIndex];

        const processedSection = {
          title:
            section?.title?.trim() || "",

          selectedService:
            section?.selectedService?.trim() || "",

          searchQuery:
            section?.searchQuery?.trim() || "",

          isMain: section?.isMain || false,

          vendors: [],
        };

        if (Array.isArray(section?.vendors)) {
          for (
            let vendorIndex = 0;
            vendorIndex < section.vendors.length;
            vendorIndex++
          ) {
            const vendor =
              section.vendors[vendorIndex];

            const processedVendor = {
              studioName:
                vendor?.studioName?.trim() || "",

              studioDescription:
                vendor?.studioDescription?.trim() || "",

              eventLocation:
                vendor?.eventLocation?.trim() || "",

              rating:
                vendor?.rating?.trim() || "",

              pricing:
                vendor?.pricing?.trim() || "",

              area:
                vendor?.area?.trim() || "",

              vendorSlug:
                vendor?.vendorSlug?.trim() || "",

              services: Array.isArray(
                vendor?.services
              )
                ? vendor.services
                    .map((s) => s?.trim())
                    .filter(Boolean)
                : [],

              portfolioImages: [],

              selected:
                vendor?.selected || false,

              isPremium:
                vendor?.isPremium || false,

              registeredVendor:
                vendor?.registeredVendor?.trim() ||
                null,
            };

            const existingImageUrls =
              Array.isArray(
                vendor?.portfolioImages
              )
                ? vendor.portfolioImages.filter(
                    (img) =>
                      typeof img === "string" &&
                      img.startsWith("http")
                  )
                : [];

            const uploadedImageUrls = [];

            let imageIndex = 0;

            while (true) {
              const imageKey =
                `otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}`;

              if (!req.files?.[imageKey]) {
                break;
              }

              const imageFile = Array.isArray(
                req.files[imageKey]
              )
                ? req.files[imageKey][0]
                : req.files[imageKey];

              if (imageFile) {
                try {
                  const result =
                    await uploadImageToCloudinary(
                      imageFile.buffer,
                      "servicepage/portfolio"
                    );

                  uploadedImageUrls.push(
                    result.secure_url
                  );
                } catch (error) {
                  console.error(
                    `Portfolio upload error ${imageIndex}:`,
                    error
                  );
                }
              }

              imageIndex++;
            }

            processedVendor.portfolioImages = [
              ...existingImageUrls,
              ...uploadedImageUrls,
            ];

            processedSection.vendors.push(
              processedVendor
            );
          }
        }

        processedOtherVendors.push(
          processedSection
        );
      }
    }

    // ----------------------------------------------------------
    // DUPLICATE SLUG
    // ----------------------------------------------------------

    if (basicInfo?.slugUrl) {
      const existingPage =
        await ServicePage.findOne({
          "basicInfo.slugUrl":
            basicInfo.slugUrl,
        }).lean();

      if (existingPage) {
        return res.status(400).json({
          success: false,
          message:
            "Slug URL already exists. Please use a unique slug.",
        });
      }
    }

    // ----------------------------------------------------------
    // VALIDATE CITY
    // ----------------------------------------------------------

    if (basicInfo?.location) {
      try {
        const cityExists =
          await City.findById(
            basicInfo.location
          );

        if (!cityExists) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid location/city ID provided",
          });
        }
      } catch (error) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid location format",
        });
      }
    }

    // ----------------------------------------------------------
    // RESOLVE PACKAGES
    // ----------------------------------------------------------

    const resolvedPackages =
      Array.isArray(
        eventPackages?.packages
      ) &&
      eventPackages.packages.length > 0
        ? eventPackages.packages
        : packages;

    const resolvedPackagesSectionTitle =
      eventPackages?.sectionTitle?.trim() ||
      packagesSectionTitle?.trim() ||
      "";

    const resolvedPackagesSectionDescription =
      eventPackages?.description?.trim() ||
      packagesSectionDescription?.trim() ||
      "";

    // ----------------------------------------------------------
    // CREATE DOCUMENT
    // ----------------------------------------------------------

    const servicePage = new ServicePage({
      basicInfo: {
        pageTitle:
          basicInfo?.pageTitle?.trim() || "",

        slugUrl:
          basicInfo?.slugUrl?.trim() || "",

        h1Description:
          basicInfo?.h1Description?.trim() || "",

        status:
          basicInfo?.status || "Published",

        location:
          basicInfo?.location || "",

        bannerImage:
          bannerImageUrl,
      },

      content: processedContent,

      gallery: {
        sectionTitle:
          gallery?.sectionTitle?.trim() ||
          "Gallery",

        images: [
          ...existingGalleryImages,
          ...uploadedGalleryImages,
        ],
      },

      seo: {
        metaTitle:
          seo?.metaTitle?.trim() || "",

        metaDescription:
          seo?.metaDescription?.trim() || "",

        focusedKeyword:
          seo?.focusedKeyword?.trim() || "",
      },

      internalLinks: {
        linkPairs: Array.isArray(
          internalLinks?.linkPairs
        )
          ? internalLinks.linkPairs
              .map((pair) => ({
                blockName:
                  pair?.blockName?.trim() || "",

                linkUrl:
                  pair?.linkUrl?.trim() || "",
              }))
              .filter(
                (pair) =>
                  pair.blockName &&
                  pair.linkUrl
              )
          : [],
      },

      mainLinks:
        normalizeMainLinks(mainLinks),

      otherVendors:
        processedOtherVendors,

      reviews: Array.isArray(reviews)
        ? reviews
            .map((review) => ({
              reviewerName:
                review?.reviewerName?.trim() ||
                "",

              reviewerContent:
                review?.reviewerContent?.trim() ||
                "",

              rating:
                typeof review?.rating ===
                "number"
                  ? Math.min(
                      Math.max(
                        review.rating,
                        1
                      ),
                      5
                    )
                  : 5,

              display:
                review?.display !== undefined
                  ? review.display
                  : true,

              pageLocation:
                review?.pageLocation ||
                "service",
            }))
            .filter(
              (review) =>
                review.reviewerName &&
                review.reviewerContent
            )
        : [],

      topSearches: Array.isArray(
        topSearches
      )
        ? topSearches
            .map((item) =>
              item?.trim()
            )
            .filter(Boolean)
        : [],

      faqs:
        normalizeFaqs(faqs),

      ratingSchema:
        normalizeRatingSchema(
          ratingSchema,
          {
            itemName:
              basicInfo?.pageTitle?.trim() ||
              "",

            description:
              seo?.metaDescription?.trim() ||
              basicInfo?.h1Description?.trim() ||
              "",
          }
        ),

      pricingPackages:
        normalizePricingPackages(
          pricingPackages
        ),

      packagesSectionTitle:
        resolvedPackagesSectionTitle,

      packagesSectionDescription:
        resolvedPackagesSectionDescription,

      services:
        normalizeServices(services),

      selectedServices:
        Array.isArray(selectedServices)
          ? selectedServices
          : [],

      packages:
        normalizePackages(
          resolvedPackages
        ),
    });

    const savedServicePage =
      await servicePage.save();

    return res.status(201).json({
      success: true,
      message:
        "Service page created successfully",
      data: savedServicePage,
    });
  } catch (error) {
    console.error(
      "Error creating service page:",
      error
    );

    if (
      error.name === "ValidationError"
    ) {
      const errors = {};

      for (const field in error.errors) {
        errors[field] =
          error.errors[field].message;
      }

      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors,
      });
    }

    if (error.code === 11000) {
      const field =
        Object.keys(
          error.keyPattern || {}
        )[0];

      return res.status(400).json({
        success: false,
        message: `${field || "Value"} already exists. Please use a unique value.`,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Error creating service page",
      error: error.message,
    });
  }
};
// ============================================================
// GET SERVICE PAGE BY BASIC INFO SLUG
// GET /api/servicepages/slug/:slugUrl
// ============================================================

export const getServicePageByBasicInfoSlug =
  async (req, res) => {
    try {
      const { slugUrl } = req.params;
      const { cityId } = req.query;

      if (
        !slugUrl ||
        slugUrl === "undefined" ||
        slugUrl === "null"
      ) {
        return res.status(400).json({
          success: false,
          message: "Slug URL is required",
          data: null,
        });
      }

      console.log(
        "Slug:",
        slugUrl,
        "CityId:",
        cityId || "(none)"
      );

      const servicePage =
        await ServicePage.findOne({
          "basicInfo.slugUrl": slugUrl,
          "basicInfo.status": "Published",
        }).populate({
          path: "selectedServices",
          match: {
            active: true,
          },
        });

      if (!servicePage) {
        return res.status(404).json({
          success: false,
          message: `No published service page found for slug "${slugUrl}"`,
          data: {
            slugUrl,
            hasServicePage: false,
          },
        });
      }

      // --------------------------------------------------------
      // RESOLVE PACKAGE EXPLORE URL
      // --------------------------------------------------------

      const resolvedPackages =
        (servicePage.packages || []).map(
          (pkg) => {
            const pkgObj =
              typeof pkg.toObject ===
              "function"
                ? pkg.toObject()
                : pkg;

            let exploreUrl =
              pkgObj.linkedSlugUrl || "";

            if (
              cityId &&
              Array.isArray(
                pkgObj.cityLinks
              )
            ) {
              const match =
                pkgObj.cityLinks.find(
                  (link) =>
                    link?.cityId?.toString() ===
                    cityId
                );

              if (
                match?.linkedSlugUrl
              ) {
                exploreUrl =
                  match.linkedSlugUrl;
              }
            }

            return {
              ...pkgObj,
              exploreUrl,
            };
          }
        );

      // --------------------------------------------------------
      // RESOLVE PAGE MAIN LINK
      // --------------------------------------------------------

      let resolvedMainLink = null;

      if (
        cityId &&
        Array.isArray(
          servicePage.mainLinks
        )
      ) {
        const match =
          servicePage.mainLinks.find(
            (link) =>
              link?.cityId?.toString() ===
              cityId
          );

        if (match?.slugUrl) {
          resolvedMainLink =
            match.slugUrl;
        }
      }

      // --------------------------------------------------------
      // RESPONSE
      // --------------------------------------------------------

      const visibleReviews =
        (servicePage.reviews || []).filter(
          (review) =>
            review.display === true
        );

      const visibleFaqs =
        normalizeFaqs(
          servicePage.faqs || []
        ).filter(
          (faq) => faq.display
        );

      const ratingReviews =
        visibleReviews.filter(
          (review) =>
            review.rating
        );

      const averageRating =
        ratingReviews.length > 0
          ? ratingReviews.reduce(
              (sum, review) =>
                sum +
                Number(
                  review.rating || 0
                ),
              0
            ) / ratingReviews.length
          : 0;

      const responseData = {
        basicInfo: {
          ...servicePage.basicInfo?.toObject?.(),
          location:
            servicePage.basicInfo
              ?.location || null,

          slugUrl:
            servicePage.basicInfo
              ?.slugUrl || slugUrl,
        },

        content:
          servicePage.content || {},

        gallery:
          servicePage.gallery || {
            sectionTitle: "Gallery",
            images: [],
          },

        seo:
          servicePage.seo || {},

        services:
          servicePage.services || [],

        selectedServices:
          servicePage.selectedServices ||
          [],

        packages:
          resolvedPackages,

        resolvedMainLink,

        blocks:
          servicePage.blocks || [],

        internalLinks:
          servicePage.internalLinks || {},

        otherVendors:
          servicePage.otherVendors || [],

        reviews:
          visibleReviews,

        topSearches:
          servicePage.topSearches || [],

        faqs:
          visibleFaqs,

        ratingSchema:
          servicePage.ratingSchema || {},

        pricingPackages:
          servicePage.pricingPackages || {},

        packagesSection: {
          title:
            servicePage
              .packagesSectionTitle ||
            servicePage.packagesSection
              ?.title ||
            "",

          description:
            servicePage
              .packagesSectionDescription ||
            servicePage.packagesSection
              ?.description ||
            "",
        },

        metadata: {
          id:
            servicePage._id,

          createdAt:
            servicePage.createdAt,

          updatedAt:
            servicePage.updatedAt,

          slug: {
            slugUrl:
              servicePage
                .basicInfo?.slugUrl ||
              slugUrl,

            hasServicePage: true,
          },

          stats: {
            servicesCount:
              servicePage.services
                ?.length || 0,

            packagesCount:
              servicePage.packages
                ?.length || 0,

            blocksCount:
              servicePage.blocks
                ?.length || 0,

            reviewsCount:
              servicePage.reviews
                ?.length || 0,

            displayReviewsCount:
              visibleReviews.length,

            otherVendorsCount:
              servicePage.otherVendors
                ?.length || 0,

            linkPairsCount:
              servicePage.internalLinks
                ?.linkPairs?.length ||
              0,

            faqsCount:
              servicePage.faqs
                ?.length || 0,

            averageRating:
              Number(
                averageRating.toFixed(1)
              ),
          },
        },
      };

      return res.status(200).json({
        success: true,
        message: `Service page data for slug "${slugUrl}" retrieved successfully`,
        data: responseData,
      });
    } catch (error) {
      console.error(
        "========== SERVICE PAGE ERROR =========="
      );

      console.error(error);
      console.error(error.stack);

      return res.status(500).json({
        success: false,
        message:
          error.message ||
          "Failed to fetch service page",
        error: error.message,
      });
    }
  };

// ============================================================
// GET ALL SERVICE PAGES
// GET /api/servicepages
// ============================================================

export const getAllServicePages =
  async (req, res) => {
    try {
      res.setHeader(
        "Cache-Control",
        "no-store"
      );

      const {
        page = 1,
        limit = 10,
        status,
        location,
        serviceCategory,
        search,
        sortBy = "updatedAt",
        sortOrder = "desc",
        isFeatured,
      } = req.query;

      const filter = {};

      if (status) {
        filter[
          "basicInfo.status"
        ] = status;
      }

      if (location) {
        filter[
          "basicInfo.location"
        ] = location;
      }

      if (serviceCategory) {
        filter[
          "basicInfo.serviceCategory"
        ] = serviceCategory;
      }

      if (
        isFeatured !== undefined
      ) {
        filter[
          "basicInfo.isFeatured"
        ] = isFeatured === "true";
      }

      if (search) {
        const searchRegex =
          new RegExp(search, "i");

        filter.$or = [
          {
            "basicInfo.pageTitle": {
              $regex: searchRegex,
            },
          },
          {
            "basicInfo.slugUrl": {
              $regex: searchRegex,
            },
          },
          {
            "basicInfo.h1Description": {
              $regex: searchRegex,
            },
          },
          {
            "basicInfo.location": {
              $regex: searchRegex,
            },
          },
          {
            "basicInfo.serviceCategory": {
              $regex: searchRegex,
            },
          },
          {
            "content.mainContent": {
              $regex: searchRegex,
            },
          },
          {
            "seo.metaTitle": {
              $regex: searchRegex,
            },
          },
          {
            "seo.metaDescription": {
              $regex: searchRegex,
            },
          },
          {
            "seo.focusedKeyword": {
              $regex: searchRegex,
            },
          },
          {
            "faqs.question": {
              $regex: searchRegex,
            },
          },
          {
            "faqs.answer": {
              $regex: searchRegex,
            },
          },
        ];
      }

      const pageNumber =
        parseInt(page, 10);

      const pageSize =
        parseInt(limit, 10);

      if (
        pageNumber < 1 ||
        pageSize < 1
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid pagination parameters",
        });
      }

      const skip =
        (pageNumber - 1) *
        pageSize;

      const sort = {};

      const validSortFields = [
        "createdAt",
        "updatedAt",
        "basicInfo.pageTitle",
        "basicInfo.status",
        "basicInfo.location",
        "basicInfo.serviceCategory",
        "basicInfo.isFeatured",
      ];

      if (
        validSortFields.includes(
          sortBy
        )
      ) {
        sort[sortBy] =
          sortOrder === "asc"
            ? 1
            : -1;
      } else {
        sort.updatedAt = -1;
      }

      const servicePages =
        await ServicePage.find(filter)
          .sort(sort)
          .skip(skip)
          .limit(pageSize)
          .lean();

      const processedServicePages =
        servicePages.map((page) => {
          const reviews =
            page.reviews || [];

          const avgRating =
            reviews.length > 0
              ? reviews.reduce(
                  (sum, review) =>
                    sum +
                    Number(
                      review.rating ||
                        0
                    ),
                  0
                ) / reviews.length
              : 0;

          return {
            _id: page._id,

            basicInfo: {
              ...page.basicInfo,

              location:
                page.basicInfo
                  ?.location || "",

              bannerImage:
                page.basicInfo
                  ?.bannerImage || "",

              serviceCategory:
                page.basicInfo
                  ?.serviceCategory ||
                "",

              priceRange:
                page.basicInfo
                  ?.priceRange || "",

              isFeatured:
                page.basicInfo
                  ?.isFeatured || false,
            },

            content: {
              mainContent:
                page.content
                  ?.mainContent
                  ? `${page.content.mainContent.substring(
                      0,
                      150
                    )}...`
                  : "",

              featuresCount:
                page.content
                  ?.features?.length ||
                0,

              benefitsCount:
                page.content
                  ?.benefits?.length ||
                0,
            },

            seo:
              page.seo || {},

            internalLinks: {
              linkPairsCount:
                page.internalLinks
                  ?.linkPairs
                  ?.length || 0,
            },

            stats: {
              reviewsCount:
                reviews.length,

              faqsCount:
                page.faqs
                  ?.length || 0,

              avgRating:
                parseFloat(
                  avgRating.toFixed(1)
                ),
            },

            createdAt:
              page.createdAt,

            updatedAt:
              page.updatedAt,
          };
        });

      const total =
        await ServicePage.countDocuments(
          filter
        );

      const totalPages =
        Math.ceil(
          total / pageSize
        );

      const categories =
        await ServicePage.distinct(
          "basicInfo.serviceCategory",
          filter
        );

      const locations =
        await ServicePage.distinct(
          "basicInfo.location",
          filter
        );

      return res.status(200).json({
        success: true,
        message:
          "Service pages fetched successfully",

        data: {
          servicePages:
            processedServicePages,

          pagination: {
            currentPage:
              pageNumber,

            totalPages,

            totalItems:
              total,

            itemsPerPage:
              pageSize,

            hasNextPage:
              pageNumber <
              totalPages,

            hasPreviousPage:
              pageNumber > 1,
          },

          filters: {
            status:
              status || null,

            location:
              location || null,

            serviceCategory:
              serviceCategory ||
              null,

            search:
              search || null,

            isFeatured:
              isFeatured || null,
          },

          filterOptions: {
            categories:
              categories.filter(
                Boolean
              ),

            locations:
              locations.filter(
                Boolean
              ),
          },
        },
      });
    } catch (error) {
      console.error(
        "Error fetching service pages:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Error fetching service pages",
        error: error.message,
      });
    }
  };
  // ============================================================
// GET SERVICE PAGE BY ID
// GET /api/servicepages/:id
// ============================================================

export const getServicePageById =
  async (req, res) => {
    try {
      const { id } = req.params;

      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid service page ID",
        });
      }

      const servicePage =
        await ServicePage.findById(id);

      if (!servicePage) {
        return res.status(404).json({
          success: false,
          message:
            "Service page not found",
        });
      }

      return res.status(200).json({
        success: true,
        message:
          "Service page fetched successfully",
        data: servicePage,
      });
    } catch (error) {
      console.error(
        "Error fetching service page:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Error fetching service page",
        error: error.message,
      });
    }
  };

// ============================================================
// GET SERVICE PAGE BY SLUG
// GET /api/servicepages/slug/:slug
// ============================================================

export const getServicePageBySlug =
  async (req, res) => {
    try {
      const { slug } = req.params;

      if (!slug) {
        return res.status(400).json({
          success: false,
          message: "Slug is required",
        });
      }

      const servicePage =
        await ServicePage.findOne({
          "basicInfo.slugUrl": slug,
        });

      if (!servicePage) {
        return res.status(404).json({
          success: false,
          message:
            "Service page not found",
        });
      }

      if (
        servicePage.basicInfo.status !==
        "Published"
      ) {
        return res.status(403).json({
          success: false,
          message:
            "This page is not published",
        });
      }

      return res.status(200).json({
        success: true,
        message:
          "Service page fetched successfully",
        data: servicePage,
      });
    } catch (error) {
      console.error(
        "Error fetching service page by slug:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Error fetching service page",
        error: error.message,
      });
    }
  };

// ============================================================
// UPDATE SERVICE PAGE
// PUT /api/servicepages/:id
// ============================================================

export const updateServicePage =
  async (req, res) => {
    try {
      const { id } = req.params;

      // --------------------------------------------------------
      // VALIDATE ID
      // --------------------------------------------------------

      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid service page ID",
        });
      }

      // --------------------------------------------------------
      // PARSE DATA
      // --------------------------------------------------------

      let data;

      if (
        req.body &&
        req.body.data
      ) {
        try {
          data = JSON.parse(
            req.body.data
          );
        } catch (error) {
          console.error(
            "JSON PARSE ERROR:",
            error
          );

          return res.status(400).json({
            success: false,
            message:
              "Invalid JSON data in form data",
          });
        }
      } else {
        data = req.body || {};
      }

      // --------------------------------------------------------
      // NORMALIZE FILES
      // --------------------------------------------------------

      if (
        req.files &&
        Array.isArray(req.files)
      ) {
        const filesObj = {};

        req.files.forEach((file) => {
          if (
            !filesObj[file.fieldname]
          ) {
            filesObj[
              file.fieldname
            ] = [];
          }

          filesObj[
            file.fieldname
          ].push(file);
        });

        req.files = filesObj;
      }

      // --------------------------------------------------------
      // FIND PAGE
      // --------------------------------------------------------

      const servicePage =
        await ServicePage.findById(id);

      if (!servicePage) {
        return res.status(404).json({
          success: false,
          message:
            "Service page not found",
        });
      }

      console.log(
        "========================================"
      );

      console.log(
        "UPDATE SERVICE PAGE"
      );

      console.log(
        "SERVICE ID:",
        id
      );

      console.log(
        "========================================"
      );

      // --------------------------------------------------------
      // BASIC INFO
      // --------------------------------------------------------

      if (data.basicInfo) {
        const incomingSlug =
          typeof data.basicInfo
            .slugUrl === "string"
            ? data.basicInfo.slugUrl.trim()
            : "";

        if (
          incomingSlug &&
          incomingSlug !==
            servicePage.basicInfo
              ?.slugUrl
        ) {
          const existingPage =
            await ServicePage.findOne({
              "basicInfo.slugUrl":
                incomingSlug,

              _id: {
                $ne: id,
              },
            });

          if (existingPage) {
            return res.status(400).json({
              success: false,
              message:
                "Slug URL already exists. Please use a unique slug.",
            });
          }
        }

        servicePage.basicInfo = {
          ...(
            servicePage.basicInfo?.toObject?.() ||
            {}
          ),

          ...data.basicInfo,

          pageTitle:
            data.basicInfo
              .pageTitle !==
            undefined
              ? String(
                  data.basicInfo
                    .pageTitle
                ).trim()
              : servicePage
                  .basicInfo
                  ?.pageTitle || "",

          slugUrl:
            data.basicInfo
              .slugUrl !==
            undefined
              ? incomingSlug
              : servicePage
                  .basicInfo
                  ?.slugUrl || "",

          h1Description:
            data.basicInfo
              .h1Description !==
            undefined
              ? String(
                  data.basicInfo
                    .h1Description
                ).trim()
              : servicePage
                  .basicInfo
                  ?.h1Description ||
                "",

          status:
            data.basicInfo
              .status ||
            servicePage
              .basicInfo
              ?.status ||
            "Published",

          location:
            data.basicInfo
              .location !==
            undefined
              ? data.basicInfo
                  .location
              : servicePage
                  .basicInfo
                  ?.location || "",

          bannerImage:
            data.basicInfo
              .bannerImage !==
            undefined
              ? data.basicInfo
                  .bannerImage
              : servicePage
                  .basicInfo
                  ?.bannerImage || "",
        };
      }

      // --------------------------------------------------------
      // CONTENT
      // --------------------------------------------------------

      if (data.content) {
        const incomingContent =
          data.content;

        servicePage.content = {
          ...(
            servicePage.content?.toObject?.() ||
            {}
          ),

          ...incomingContent,

          mainHeading:
            incomingContent
              .mainHeading !==
            undefined
              ? String(
                  incomingContent
                    .mainHeading
                ).trim()
              : servicePage
                  .content
                  ?.mainHeading ||
                "",

          mainTitle:
            incomingContent
              .mainTitle !==
            undefined
              ? String(
                  incomingContent
                    .mainTitle
                ).trim()
              : servicePage
                  .content
                  ?.mainTitle ||
                "",

          mainDescription:
            incomingContent
              .mainDescription !==
            undefined
              ? cleanHtml(
                  incomingContent
                    .mainDescription
                )
              : servicePage
                  .content
                  ?.mainDescription ||
                "",

          subDescription:
            incomingContent
              .subDescription !==
            undefined
              ? String(
                  incomingContent
                    .subDescription
                ).trim()
              : servicePage
                  .content
                  ?.subDescription ||
                "",

          sections:
            Array.isArray(
              incomingContent.sections
            )
              ? incomingContent.sections
                  .map(
                    (section) => ({
                      heading:
                        section?.heading?.trim() ||
                        "",

                      paragraph:
                        cleanHtml(
                          section?.paragraph ||
                            ""
                        ),

                      points:
                        Array.isArray(
                          section?.points
                        )
                          ? section.points
                              .map(
                                (p) =>
                                  p?.trim()
                              )
                              .filter(
                                Boolean
                              )
                          : [],
                    })
                  )
                  .filter(
                    (section) =>
                      section.heading ||
                      section.paragraph ||
                      section.points
                        .length > 0
                  )
              : servicePage
                  .content
                  ?.sections ||
                [],
        };
      }

      // --------------------------------------------------------
      // GALLERY
      // --------------------------------------------------------

      if (data.gallery) {
        const existingGalleryImages =
          Array.isArray(
            data.gallery.images
          )
            ? data.gallery.images
                .filter(
                  (img) =>
                    img?.url
                )
                .map((img) => ({
                  url: String(
                    img.url
                  ).trim(),

                  caption:
                    img?.caption?.trim() ||
                    "",
                }))
            : [];

        const uploadedGalleryImages =
          [];

        let galleryIndex = 0;

        while (true) {
          const fileKey =
            `galleryImage${galleryIndex}`;

          if (
            !req.files?.[fileKey]
          ) {
            break;
          }

          const file = Array.isArray(
            req.files[fileKey]
          )
            ? req.files[
                fileKey
              ][0]
            : req.files[fileKey];

          if (file) {
            try {
              const result =
                await uploadImageToCloudinary(
                  file.buffer,
                  "servicepage/gallery"
                );

              uploadedGalleryImages.push(
                {
                  url:
                    result.secure_url,

                  caption:
                    req.body?.[
                      `galleryCaption${galleryIndex}`
                    ] || "",
                }
              );
            } catch (error) {
              console.error(
                `Gallery upload error ${galleryIndex}:`,
                error
              );
            }
          }

          galleryIndex++;
        }

        servicePage.gallery = {
          sectionTitle:
            data.gallery
              .sectionTitle
              ?.trim() ||
            servicePage.gallery
              ?.sectionTitle ||
            "Gallery",

          images: [
            ...existingGalleryImages,
            ...uploadedGalleryImages,
          ],
        };
      }

      // --------------------------------------------------------
      // SEO
      // --------------------------------------------------------

      if (data.seo) {
        servicePage.seo = {
          ...(
            servicePage.seo?.toObject?.() ||
            {}
          ),

          ...data.seo,

          metaTitle:
            data.seo.metaTitle !==
            undefined
              ? String(
                  data.seo.metaTitle
                ).trim()
              : servicePage.seo
                  ?.metaTitle ||
                "",

          metaDescription:
            data.seo
              .metaDescription !==
            undefined
              ? String(
                  data.seo
                    .metaDescription
                ).trim()
              : servicePage.seo
                  ?.metaDescription ||
                "",

          focusedKeyword:
            data.seo
              .focusedKeyword !==
            undefined
              ? String(
                  data.seo
                    .focusedKeyword
                ).trim()
              : servicePage.seo
                  ?.focusedKeyword ||
                "",
        };
      }

      // --------------------------------------------------------
      // INTERNAL LINKS
      // --------------------------------------------------------

      if (
        data.internalLinks
      ) {
        servicePage.internalLinks = {
          linkPairs:
            Array.isArray(
              data.internalLinks
                .linkPairs
            )
              ? data.internalLinks.linkPairs
                  .map(
                    (pair) => ({
                      blockName:
                        pair?.blockName?.trim() ||
                        "",

                      linkUrl:
                        pair?.linkUrl?.trim() ||
                        "",
                    })
                  )
                  .filter(
                    (pair) =>
                      pair.blockName &&
                      pair.linkUrl
                  )
              : [],
        };
      }

      // --------------------------------------------------------
      // MAIN LINKS
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.mainLinks
        )
      ) {
        const processedMainLinks =
          [];

        for (const link of data.mainLinks) {
          if (!link) continue;

          const cityId =
            link.cityId ||
            link.city ||
            link._id;

          const slugUrl =
            typeof link.slugUrl ===
            "string"
              ? link.slugUrl.trim()
              : typeof link.linkUrl ===
                "string"
              ? link.linkUrl.trim()
              : "";

          if (
            !cityId ||
            !slugUrl
          ) {
            continue;
          }

          if (
            !mongoose.Types.ObjectId.isValid(
              cityId
            )
          ) {
            console.warn(
              "Invalid cityId in mainLinks:",
              cityId
            );

            continue;
          }

          processedMainLinks.push(
            {
              cityId:
                new mongoose.Types.ObjectId(
                  cityId
                ),

              slugUrl,
            }
          );
        }

        servicePage.mainLinks =
          processedMainLinks;
      }
            // --------------------------------------------------------
      // OTHER VENDORS
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.otherVendors
        )
      ) {
        servicePage.otherVendors =
          data.otherVendors;
      }

      // --------------------------------------------------------
      // REVIEWS
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.reviews
        )
      ) {
        servicePage.reviews =
          data.reviews.map(
            (review) => ({
              reviewerName:
                review?.reviewerName?.trim() ||
                "",

              reviewerContent:
                review?.reviewerContent?.trim() ||
                "",

              rating: Math.min(
                Math.max(
                  Number(
                    review?.rating
                  ) || 5,
                  1
                ),
                5
              ),

              display:
                review?.display ??
                true,

              pageLocation:
                review?.pageLocation ||
                "service",
            })
          );
      }

      // --------------------------------------------------------
      // TOP SEARCHES
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.topSearches
        )
      ) {
        servicePage.topSearches =
          data.topSearches
            .map((item) =>
              typeof item ===
              "string"
                ? item.trim()
                : ""
            )
            .filter(Boolean);
      }

      // --------------------------------------------------------
      // FAQS
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.faqs
        )
      ) {
        servicePage.faqs =
          normalizeFaqs(
            data.faqs
          );
      }

      // --------------------------------------------------------
      // RATING SCHEMA
      // --------------------------------------------------------

      if (
        data.ratingSchema
      ) {
        servicePage.ratingSchema =
          normalizeRatingSchema(
            data.ratingSchema
          );
      }

      // --------------------------------------------------------
      // PRICING PACKAGES
      // --------------------------------------------------------

      if (
        data.pricingPackages
      ) {
        servicePage.pricingPackages =
          normalizePricingPackages(
            data.pricingPackages
          );
      }

      // --------------------------------------------------------
      // SERVICES
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.services
        )
      ) {
        servicePage.services =
          normalizeServices(
            data.services
          );
      }

      // --------------------------------------------------------
      // SELECTED SERVICES
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.selectedServices
        )
      ) {
        servicePage.selectedServices =
          data.selectedServices
            .map((service) =>
              typeof service ===
              "object"
                ? service?._id
                : service
            )
            .filter(Boolean);
      }

      // --------------------------------------------------------
      // PACKAGE SECTION TITLE
      // --------------------------------------------------------

      if (
        data.packagesSectionTitle !==
        undefined
      ) {
        servicePage.packagesSectionTitle =
          String(
            data.packagesSectionTitle ||
              ""
          ).trim();
      }

      // --------------------------------------------------------
      // PACKAGE SECTION DESCRIPTION
      // --------------------------------------------------------

      if (
        data.packagesSectionDescription !==
        undefined
      ) {
        servicePage.packagesSectionDescription =
          String(
            data.packagesSectionDescription ||
              ""
          ).trim();
      }

      // --------------------------------------------------------
      // PACKAGES
      // --------------------------------------------------------

      if (
        Array.isArray(
          data.packages
        )
      ) {
        servicePage.packages =
          normalizePackages(
            data.packages
          );
      }

      // --------------------------------------------------------
      // EVENT PACKAGES
      // --------------------------------------------------------

      if (
        data.eventPackages
      ) {
        if (
          Array.isArray(
            data.eventPackages
              .packages
          )
        ) {
          servicePage.packages =
            normalizePackages(
              data.eventPackages
                .packages
            );
        }

        if (
          data.eventPackages
            .sectionTitle !==
            undefined ||
          data.eventPackages
            .description !==
            undefined
        ) {
          servicePage.packagesSection = {
            title:
              data.eventPackages
                .sectionTitle
                ?.trim() ||
              servicePage
                .packagesSection
                ?.title ||
              "",

            description:
              data.eventPackages
                .description
                ?.trim() ||
              servicePage
                .packagesSection
                ?.description ||
              "",
          };
        }
      }

      // --------------------------------------------------------
      // BANNER IMAGE
      // --------------------------------------------------------

      if (
        req.files?.bannerImage
      ) {
        const bannerFile =
          Array.isArray(
            req.files
              .bannerImage
          )
            ? req.files
                .bannerImage[0]
            : req.files
                .bannerImage;

        if (bannerFile) {
          try {
            const result =
              await uploadImageToCloudinary(
                bannerFile.buffer,
                "servicepage/banners"
              );

            servicePage.basicInfo.bannerImage =
              result.secure_url;
          } catch (error) {
            console.error(
              "Banner upload error:",
              error
            );

            return res.status(400).json({
              success: false,
              message:
                "Failed to upload banner image",
            });
          }
        }
      }

      // --------------------------------------------------------
      // UPDATED TIMESTAMP
      // --------------------------------------------------------

      servicePage.contentLastUpdated =
        new Date();

      // --------------------------------------------------------
      // SAVE
      // --------------------------------------------------------

      const updatedServicePage =
        await servicePage.save();

      // --------------------------------------------------------
      // DEBUG
      // --------------------------------------------------------

      console.log(
        "========================================"
      );

      console.log(
        "SAVED MAIN LINKS:",
        JSON.stringify(
          updatedServicePage.mainLinks,
          null,
          2
        )
      );

      console.log(
        "SAVED PACKAGE URLS:",
        JSON.stringify(
          updatedServicePage.packages?.map(
            (pkg) => ({
              title:
                pkg.title,

              linkedSlugUrl:
                pkg.linkedSlugUrl,

              cityLinks:
                pkg.cityLinks,
            })
          ),
          null,
          2
        )
      );

      console.log(
        "========================================"
      );

      // --------------------------------------------------------
      // NEXT.JS REVALIDATION
      // --------------------------------------------------------

      try {
        const revalidateUrl =
          process.env
            .NEXTJS_REVALIDATE_URL ||
          "https://phozt.com/api/revalidate";

        await fetch(
          revalidateUrl,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",

              "x-revalidate-secret":
                process.env
                  .REVALIDATE_SECRET ||
                "",
            },

            body: JSON.stringify({
              slugUrl:
                updatedServicePage
                  .basicInfo
                  .slugUrl,
            }),
          }
        );
      } catch (error) {
        console.error(
          "Revalidation failed:",
          error.message
        );
      }

      // --------------------------------------------------------
      // RESPONSE
      // --------------------------------------------------------

      return res.status(200).json({
        success: true,
        message:
          "Service page updated successfully",
        data: updatedServicePage,
      });
    } catch (error) {
      console.error(
        "========== UPDATE SERVICE PAGE ERROR =========="
      );

      console.error(error);
      console.error(error.stack);

      if (
        error.name ===
        "ValidationError"
      ) {
        const errors = {};

        for (const field in error.errors) {
          errors[field] =
            error.errors[field]
              .message;
        }

        return res.status(400).json({
          success: false,
          message:
            "Validation Error",
          errors,
        });
      }

      if (
        error.code === 11000
      ) {
        const field =
          Object.keys(
            error.keyPattern || {}
          )[0];

        return res.status(400).json({
          success: false,
          message: `${
            field || "Value"
          } already exists. Please use a unique value.`,
        });
      }

      return res.status(500).json({
        success: false,
        message:
          error.message ||
          "Error updating service page",
        error: error.message,
      });
    }
  };

// ============================================================
// DELETE SERVICE PAGE
// DELETE /api/servicepages/:id
// ============================================================
//
// THIS FUNCTION FIXES YOUR CURRENT ERROR:
// "does not provide an export named 'deleteServicePage'"
// ============================================================

export const deleteServicePage =
  async (req, res) => {
    try {
      const { id } = req.params;

      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid service page ID",
        });
      }

      const servicePage =
        await ServicePage.findById(id);

      if (!servicePage) {
        return res.status(404).json({
          success: false,
          message:
            "Service page not found",
        });
      }

      await ServicePage.findByIdAndDelete(
        id
      );

      return res.status(200).json({
        success: true,
        message:
          "Service page deleted successfully",
        data: {
          _id: id,
        },
      });
    } catch (error) {
      console.error(
        "Error deleting service page:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Error deleting service page",
        error: error.message,
      });
    }
  };

// ============================================================
// DELETE SERVICE REVIEW
// DELETE /api/pages/service/:id/reviews/:reviewId
// ============================================================

export const deleteServiceReview =
  async (req, res) => {
    try {
      const {
        id,
        reviewId,
      } = req.params;

      if (
        !mongoose.Types.ObjectId.isValid(
          id
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid service page ID",
        });
      }

      const updatedPage =
        await ServicePage.findByIdAndUpdate(
          id,
          {
            $pull: {
              reviews: {
                _id: reviewId,
              },
            },
          },
          {
            new: true,
          }
        );

      if (!updatedPage) {
        return res.status(404).json({
          success: false,
          message:
            "Service page not found",
        });
      }

      return res.status(200).json({
        success: true,
        message:
          "Review deleted successfully",
        data: updatedPage,
      });
    } catch (error) {
      console.error(
        "Error deleting service review:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          error.message ||
          "Failed to delete review",
      });
    }
  };
  // ============================================================
// SEARCH SERVICE PAGES
// GET /api/servicepages/search
// ============================================================

export const searchServicePages =
  async (req, res) => {
    try {
      const {
        query = "",
        page = 1,
        limit = 10,
      } = req.query;

      const trimmedQuery =
        String(query).trim();

      // --------------------------------------------------------
      // EMPTY SEARCH
      // --------------------------------------------------------

      if (!trimmedQuery) {
        return res.status(200).json({
          success: true,
          message:
            "Search query is empty",
          data: [],
        });
      }

      // --------------------------------------------------------
      // ESCAPE REGEX
      // --------------------------------------------------------

      const escapedQuery =
        trimmedQuery.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

      const looseRegex =
        new RegExp(
          escapedQuery,
          "i"
        );

      // --------------------------------------------------------
      // SEARCH FILTER
      // --------------------------------------------------------

      const filter = {
        "basicInfo.status":
          "Published",

        $or: [
          {
            "basicInfo.pageTitle":
              looseRegex,
          },

          {
            "basicInfo.h1Description":
              looseRegex,
          },

          {
            "seo.metaTitle":
              looseRegex,
          },

          {
            "seo.focusedKeyword":
              looseRegex,
          },

          {
            topSearches:
              looseRegex,
          },
        ],
      };

      // --------------------------------------------------------
      // GET CANDIDATES
      // --------------------------------------------------------

      const candidates =
        await ServicePage.find(
          filter
        )
          .select(
            [
              "basicInfo.pageTitle",
              "basicInfo.slugUrl",
              "basicInfo.bannerImage",
              "basicInfo.h1Description",
              "topSearches",
              "seo.focusedKeyword",
            ].join(" ")
          )
          .limit(50)
          .lean();

      // --------------------------------------------------------
      // RANKING
      // --------------------------------------------------------

      const queryLower =
        trimmedQuery.toLowerCase();

      const scorePage = (
        page
      ) => {
        const title =
          (
            page?.basicInfo
              ?.pageTitle || ""
          ).toLowerCase();

        const keyword =
          (
            page?.seo
              ?.focusedKeyword || ""
          ).toLowerCase();

        const topSearchesLower =
          (
            page?.topSearches || []
          ).map((item) =>
            String(item || "")
              .toLowerCase()
          );

        // Exact title
        if (
          title === queryLower
        ) {
          return 100;
        }

        // Title starts with query
        if (
          title.startsWith(
            queryLower
          )
        ) {
          return 80;
        }

        // Title contains query
        if (
          title.includes(
            queryLower
          )
        ) {
          return 60;
        }

        // Keyword contains query
        if (
          keyword.includes(
            queryLower
          )
        ) {
          return 40;
        }

        // Top searches contains query
        if (
          topSearchesLower.some(
            (item) =>
              item.includes(
                queryLower
              )
          )
        ) {
          return 30;
        }

        return 10;
      };

      // --------------------------------------------------------
      // SORT BY SCORE
      // --------------------------------------------------------

      const ranked =
        candidates
          .map((page) => ({
            page,

            score:
              scorePage(page),
          }))
          .sort(
            (a, b) =>
              b.score -
              a.score
          )
          .map(
            ({ page }) =>
              page
          );

      // --------------------------------------------------------
      // PAGINATION
      // --------------------------------------------------------

      const pageNumber =
        Math.max(
          parseInt(page, 10) ||
            1,
          1
        );

      const pageSize =
        Math.max(
          parseInt(
            limit,
            10
          ) || 10,
          1
        );

      const start =
        (pageNumber - 1) *
        pageSize;

      const paginated =
        ranked.slice(
          start,
          start + pageSize
        );

      // --------------------------------------------------------
      // RESPONSE
      // --------------------------------------------------------

      return res.status(200).json({
        success: true,
        message:
          "Search results fetched successfully",

        data: paginated,

        pagination: {
          currentPage:
            pageNumber,

          totalItems:
            ranked.length,

          itemsPerPage:
            pageSize,

          totalPages:
            Math.ceil(
              ranked.length /
                pageSize
            ),
        },
      });
    } catch (error) {
      console.error(
        "Error searching service pages:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Error searching service pages",
        error: error.message,
      });
    }
  };
  // ============================================================
// ADD SERVICE REVIEW
// POST /api/pages/service/:id/reviews
// ============================================================

export const addServiceReview = async (req, res) => {
  try {
    const { id } = req.params;

    // --------------------------------------------------------
    // VALIDATE SERVICE PAGE ID
    // --------------------------------------------------------

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service page ID",
      });
    }

    // --------------------------------------------------------
    // VALIDATE REQUEST BODY
    // --------------------------------------------------------

    const {
      reviewerName,
      reviewerContent,
      rating,
      display,
      pageLocation,
    } = req.body;

    if (!reviewerName || !reviewerContent) {
      return res.status(400).json({
        success: false,
        message:
          "Reviewer name and review content are required",
      });
    }

    // --------------------------------------------------------
    // VALIDATE RATING
    // --------------------------------------------------------

    const normalizedRating = Math.min(
      Math.max(Number(rating) || 5, 1),
      5
    );

    // --------------------------------------------------------
    // FIND SERVICE PAGE
    // --------------------------------------------------------

    const servicePage = await ServicePage.findById(id);

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: "Service page not found",
      });
    }

    // --------------------------------------------------------
    // CREATE REVIEW
    // --------------------------------------------------------

    const newReview = {
      reviewerName: String(reviewerName).trim(),

      reviewerContent: String(
        reviewerContent
      ).trim(),

      rating: normalizedRating,

      display:
        display !== undefined
          ? Boolean(display)
          : true,

      pageLocation:
        pageLocation || "service",
    };

    // --------------------------------------------------------
    // ADD REVIEW
    // --------------------------------------------------------

    servicePage.reviews.push(newReview);

    servicePage.contentLastUpdated = new Date();

    await servicePage.save();

    // --------------------------------------------------------
    // RESPONSE
    // --------------------------------------------------------

    return res.status(201).json({
      success: true,
      message: "Review added successfully",
      data: servicePage,
    });
  } catch (error) {
    console.error(
      "Error adding service review:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to add service review",
      error: error.message,
    });
  }
};
// ============================================================
// BULK DELETE SERVICE PAGES
// DELETE /api/pages/service/bulk-delete
// ============================================================

export const bulkDeleteServicePages = async (req, res) => {
  try {
    const { ids } = req.body;

    // --------------------------------------------------------
    // VALIDATE IDS
    // --------------------------------------------------------

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one service page ID",
      });
    }

    // --------------------------------------------------------
    // VALIDATE OBJECT IDS
    // --------------------------------------------------------

    const invalidIds = ids.filter(
      (id) => !mongoose.Types.ObjectId.isValid(id)
    );

    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: "One or more service page IDs are invalid",
        invalidIds,
      });
    }

    // --------------------------------------------------------
    // DELETE SERVICE PAGES
    // --------------------------------------------------------

    const result = await ServicePage.deleteMany({
      _id: {
        $in: ids,
      },
    });

    // --------------------------------------------------------
    // RESPONSE
    // --------------------------------------------------------

    return res.status(200).json({
      success: true,
      message: `${result.deletedCount} service page(s) deleted successfully`,
      data: {
        requestedCount: ids.length,
        deletedCount: result.deletedCount,
        ids,
      },
    });
  } catch (error) {
    console.error(
      "Error bulk deleting service pages:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Error bulk deleting service pages",
      error: error.message,
    });
  }
};
// ============================================================
// GET SERVICE PAGE BY LOCATION
// GET /api/pages/service/location/:cityId
// ============================================================

export const getServicePageByLocation = async (req, res) => {
  try {
    const { cityId } = req.params;

    if (!cityId) {
      return res.status(400).json({
        success: false,
        message: "City ID is required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(cityId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid city ID",
      });
    }

    const servicePages = await ServicePage.find({
      "basicInfo.location": cityId,
    })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Service pages fetched successfully",
      data: servicePages,
    });
  } catch (error) {
    console.error(
      "Error fetching service pages by location:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Error fetching service pages by location",
      error: error.message,
    });
  }
};


// ============================================================
// UPDATE SERVICE PAGE STATUS
// PATCH /api/pages/service/:id/status
// ============================================================

export const updateServicePageStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service page ID",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    const allowedStatuses = [
      "Published",
      "Draft",
      "Archived",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${allowedStatuses.join(
          ", "
        )}`,
      });
    }

    const servicePage =
      await ServicePage.findByIdAndUpdate(
        id,
        {
          "basicInfo.status": status,
          contentLastUpdated: new Date(),
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: "Service page not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service page status updated successfully",
      data: servicePage,
    });
  } catch (error) {
    console.error(
      "Error updating service page status:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Error updating service page status",
      error: error.message,
    });
  }
};


// ============================================================
// GET SERVICE VENDOR BY SLUG
// GET /api/pages/service/vendor/:vendorSlug
// ============================================================

export const getServiceVendorBySlug = async (req, res) => {
  try {
    const { vendorSlug } = req.params;

    if (!vendorSlug) {
      return res.status(400).json({
        success: false,
        message: "Vendor slug is required",
      });
    }

    const servicePage =
      await ServicePage.findOne({
        "otherVendors.vendors.vendorSlug": vendorSlug,
        "basicInfo.status": "Published",
      }).lean();

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found",
      });
    }

    let vendor = null;
    let vendorSection = null;

    for (const section of servicePage.otherVendors || []) {
      const foundVendor = (section.vendors || []).find(
        (item) => item.vendorSlug === vendorSlug
      );

      if (foundVendor) {
        vendor = foundVendor;
        vendorSection = section;
        break;
      }
    }

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vendor fetched successfully",
      data: {
        vendor,
        section: vendorSection,
        servicePage: {
          _id: servicePage._id,
          pageTitle: servicePage.basicInfo?.pageTitle,
          slugUrl: servicePage.basicInfo?.slugUrl,
          location: servicePage.basicInfo?.location,
        },
      },
    });
  } catch (error) {
    console.error(
      "Error fetching service vendor:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Error fetching service vendor",
      error: error.message,
    });
  }
};


// ============================================================
// GET SERVICE PAGE STATS
// GET /api/pages/service/stats
// ============================================================

export const getServicePageStats = async (req, res) => {
  try {
    const total = await ServicePage.countDocuments();

    const published = await ServicePage.countDocuments({
      "basicInfo.status": "Published",
    });

    const draft = await ServicePage.countDocuments({
      "basicInfo.status": "Draft",
    });

    const archived = await ServicePage.countDocuments({
      "basicInfo.status": "Archived",
    });

    const pages = await ServicePage.find()
      .select("reviews faqs packages services")
      .lean();

    let totalReviews = 0;
    let totalFaqs = 0;
    let totalPackages = 0;
    let totalServices = 0;

    pages.forEach((page) => {
      totalReviews += page.reviews?.length || 0;
      totalFaqs += page.faqs?.length || 0;
      totalPackages += page.packages?.length || 0;
      totalServices += page.services?.length || 0;
    });

    return res.status(200).json({
      success: true,
      message: "Service page statistics fetched successfully",
      data: {
        total,
        published,
        draft,
        archived,
        totalReviews,
        totalFaqs,
        totalPackages,
        totalServices,
      },
    });
  } catch (error) {
    console.error(
      "Error fetching service page stats:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Error fetching service page statistics",
      error: error.message,
    });
  }
};


// ============================================================
// UPDATE SERVICE REVIEW
// PUT /api/pages/service/:id/reviews/:reviewId
// ============================================================

export const updateServiceReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service page ID",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const servicePage =
      await ServicePage.findById(id);

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: "Service page not found",
      });
    }

    const review =
      servicePage.reviews.id(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    const {
      reviewerName,
      reviewerContent,
      rating,
      display,
      pageLocation,
    } = req.body;

    if (reviewerName !== undefined) {
      review.reviewerName =
        String(reviewerName).trim();
    }

    if (reviewerContent !== undefined) {
      review.reviewerContent =
        String(reviewerContent).trim();
    }

    if (rating !== undefined) {
      review.rating = Math.min(
        Math.max(Number(rating) || 5, 1),
        5
      );
    }

    if (display !== undefined) {
      review.display =
        display === true ||
        display === "true";
    }

    if (pageLocation !== undefined) {
      review.pageLocation =
        pageLocation;
    }

    servicePage.contentLastUpdated =
      new Date();

    await servicePage.save();

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      data: servicePage,
    });
  } catch (error) {
    console.error(
      "Error updating service review:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Error updating service review",
      error: error.message,
    });
  }
};


// ============================================================
// TOGGLE SERVICE REVIEW DISPLAY
// PATCH /api/pages/service/:id/reviews/:reviewId/display
// ============================================================

export const toggleServiceReviewDisplay = async (
  req,
  res
) => {
  try {
    const { id, reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service page ID",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const servicePage =
      await ServicePage.findById(id);

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: "Service page not found",
      });
    }

    const review =
      servicePage.reviews.id(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    review.display = !review.display;

    servicePage.contentLastUpdated =
      new Date();

    await servicePage.save();

    return res.status(200).json({
      success: true,
      message: `Review ${
        review.display ? "enabled" : "disabled"
      } successfully`,
      data: {
        review,
        servicePage,
      },
    });
  } catch (error) {
    console.error(
      "Error toggling service review display:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Error toggling service review display",
      error: error.message,
    });
  }
};
// [SERVER] controller/pages/servicePageController.js
// [SERVER] src/controller/pages/servicePageController.js
// (one extra level deeper — needs ../../)

import ServicePage from '../../model/servicePageModel.js';
import City from '../../model/cityModel.js';
import { uploadImageToCloudinary } from '../../config/cloudinaryUpload.js';
import {
  cleanHtml,
  normalizeFaqs,
  normalizeRatingSchema,
  normalizePricingPackages,
  normalizePackages,
  normalizeServices,
  normalizeMainLinks,
} from '../../utils/pageNormalizers.js';

export const createServicePage = async (req, res) => {
  try {
    console.log('=== CREATE SERVICE PAGE REQUEST START ===');

    if (req.files) {
      if (Array.isArray(req.files)) {
        const filesObj = {};
        req.files.forEach((file) => {
          if (!filesObj[file.fieldname]) {
            filesObj[file.fieldname] = [];
          }
          filesObj[file.fieldname].push(file);
        });
        req.files = filesObj;
      }
    }

    let data;

    if (req.body && req.body.data) {
      try {
        data = JSON.parse(req.body.data);
      } catch (parseError) {
        return res.status(400).json({
          success: false,
          message: 'Invalid JSON data in form data',
        });
      }
    } else if (req.body && (req.body.basicInfo || req.body.pageTitle)) {
      data = req.body;
    } else {
      return res.status(400).json({
        success: false,
        message: 'No data provided',
      });
    }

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
      packagesSectionTitle = '',
      packagesSectionDescription = '',
    } = data;

    let bannerImageUrl = basicInfo?.bannerImage || '';

    if (req.files?.bannerImage) {
      const bannerFile = Array.isArray(req.files.bannerImage)
        ? req.files.bannerImage[0]
        : req.files.bannerImage;

      if (bannerFile) {
        try {
          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            'servicepage/banners'
          );
          bannerImageUrl = result.secure_url;
        } catch (uploadError) {
          return res.status(400).json({
            success: false,
            message: 'Failed to upload banner image',
          });
        }
      }
    }

    let processedContent = {
      mainHeading: '',
      mainTitle: '',
      mainDescription: '',
      subDescription: '',
      sections: [],
    };

    if (content) {
      processedContent = {
        mainHeading: content?.mainHeading?.trim() || '',
        mainTitle: content?.mainTitle?.trim() || '',
        mainDescription: cleanHtml(content?.mainDescription),
        subDescription: content?.subDescription?.trim() || '',
        sections: [],
      };

      if (Array.isArray(content?.sections)) {
        for (let i = 0; i < content.sections.length; i++) {
          const section = content.sections[i];
          const processedSection = {
            heading: section.heading?.trim() || '',
            paragraph: cleanHtml(section.paragraph),
            points: Array.isArray(section.points)
              ? section.points.map((p) => p?.trim()).filter(Boolean)
              : [],
          };

          if (
            processedSection.heading ||
            processedSection.paragraph ||
            processedSection.points.length > 0
          ) {
            processedContent.sections.push(processedSection);
          }
        }
      }
    }

    // Gallery — existing image URLs come through in `gallery.images`;
    // new files arrive as galleryImage0, galleryImage1, ... with a
    // matching galleryCaption0, galleryCaption1, ... alongside.
    const existingGalleryImages = Array.isArray(gallery?.images)
      ? gallery.images
          .filter((img) => img?.url)
          .map((img) => ({ url: img.url, caption: img.caption?.trim() || '' }))
      : [];

    const uploadedGalleryImages = [];
    let galleryIndex = 0;
    let hasMoreGalleryFiles = true;

    while (hasMoreGalleryFiles) {
      const fileKey = `galleryImage${galleryIndex}`;
      if (req.files?.[fileKey]) {
        const file = Array.isArray(req.files[fileKey])
          ? req.files[fileKey][0]
          : req.files[fileKey];

        if (file) {
          try {
            const result = await uploadImageToCloudinary(
              file.buffer,
              'servicepage/gallery'
            );
            uploadedGalleryImages.push({
              url: result.secure_url,
              caption: req.body?.[`galleryCaption${galleryIndex}`] || '',
            });
          } catch (uploadError) {
            console.error(`Gallery image upload error at index ${galleryIndex}:`, uploadError);
          }
        }
        galleryIndex++;
      } else {
        hasMoreGalleryFiles = false;
      }
    }

    const processedOtherVendors = [];
    if (Array.isArray(otherVendors)) {
      for (let sectionIndex = 0; sectionIndex < otherVendors.length; sectionIndex++) {
        const section = otherVendors[sectionIndex];
        const processedSection = {
          title: section.title?.trim() || '',
          selectedService: section.selectedService?.trim() || '',
          searchQuery: section.searchQuery?.trim() || '',
          isMain: section.isMain || false,
          vendors: [],
        };

        if (Array.isArray(section.vendors)) {
          for (let vendorIndex = 0; vendorIndex < section.vendors.length; vendorIndex++) {
            const vendor = section.vendors[vendorIndex];
            const processedVendor = {
              studioName: vendor.studioName?.trim() || '',
              studioDescription: vendor.studioDescription?.trim() || '',
              eventLocation: vendor.eventLocation?.trim() || '',
              rating: vendor.rating?.trim() || '',
              pricing: vendor.pricing?.trim() || '',
              area: vendor.area?.trim() || '',
              vendorSlug: vendor.vendorSlug?.trim() || '',
              services: Array.isArray(vendor.services)
                ? vendor.services.map((s) => s?.trim()).filter(Boolean)
                : [],
              portfolioImages: [],
              selected: vendor.selected || false,
              isPremium: vendor.isPremium || false,
              registeredVendor: vendor.registeredVendor?.trim() || null,
            };

            const existingImageUrls = Array.isArray(vendor.portfolioImages)
              ? vendor.portfolioImages.filter(
                  (img) => typeof img === 'string' && img.startsWith('http')
                )
              : [];

            const uploadedImageUrls = [];
            let imageIndex = 0;
            let hasMoreImages = true;

            while (hasMoreImages) {
              const imageKey = `otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}`;

              if (req.files?.[imageKey]) {
                const imageFile = Array.isArray(req.files[imageKey])
                  ? req.files[imageKey][0]
                  : req.files[imageKey];

                if (imageFile) {
                  try {
                    const result = await uploadImageToCloudinary(
                      imageFile.buffer,
                      'servicepage/portfolio'
                    );
                    uploadedImageUrls.push(result.secure_url);
                  } catch (uploadError) {
                    console.error(`Upload error for portfolio image ${imageIndex}:`, uploadError);
                  }
                }
                imageIndex++;
              } else {
                hasMoreImages = false;
              }
            }

            processedVendor.portfolioImages = [...existingImageUrls, ...uploadedImageUrls];
            processedSection.vendors.push(processedVendor);
          }
        }

        processedOtherVendors.push(processedSection);
      }
    }

    if (basicInfo?.slugUrl) {
      const existingPage = await ServicePage.findOne({
        'basicInfo.slugUrl': basicInfo.slugUrl,
      }).lean();

      if (existingPage) {
        return res.status(400).json({
          success: false,
          message: 'Slug URL already exists. Please use a unique slug.',
        });
      }
    }

    if (basicInfo?.location) {
      try {
        const cityExists = await City.findById(basicInfo.location);
        if (!cityExists) {
          return res.status(400).json({
            success: false,
            message: 'Invalid location/city ID provided',
          });
        }
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: 'Invalid location format',
        });
      }
    }

    // Event Packages tab takes priority over legacy top-level `packages`
    // when both are present in the create payload.
    const resolvedPackages = Array.isArray(eventPackages?.packages) && eventPackages.packages.length > 0
      ? eventPackages.packages
      : packages;

    const resolvedPackagesSectionTitle =
      eventPackages?.sectionTitle?.trim() || packagesSectionTitle?.trim() || '';

    const resolvedPackagesSectionDescription =
      eventPackages?.description?.trim() || packagesSectionDescription?.trim() || '';

    const servicePage = new ServicePage({
      basicInfo: {
        pageTitle: basicInfo?.pageTitle?.trim() || '',
        slugUrl: basicInfo?.slugUrl?.trim() || '',
        h1Description: basicInfo?.h1Description?.trim() || '',
        status: basicInfo?.status || 'Published',
        location: basicInfo?.location || '',
        bannerImage: bannerImageUrl,
      },
      content: {
        mainHeading: processedContent.mainHeading,
        mainTitle: processedContent.mainTitle,
        mainDescription: processedContent.mainDescription,
        subDescription: processedContent.subDescription,
        sections: processedContent.sections,
      },
      gallery: {
        sectionTitle: gallery?.sectionTitle?.trim() || 'Gallery',
        images: [...existingGalleryImages, ...uploadedGalleryImages],
      },
      seo: {
        metaTitle: seo?.metaTitle?.trim() || '',
        metaDescription: seo?.metaDescription?.trim() || '',
        focusedKeyword: seo?.focusedKeyword?.trim() || '',
      },
      internalLinks: {
        linkPairs: Array.isArray(internalLinks?.linkPairs)
          ? internalLinks.linkPairs
              .map((pair) => ({
                blockName: pair.blockName?.trim() || '',
                linkUrl: pair.linkUrl?.trim() || '',
              }))
              .filter((pair) => pair.blockName && pair.linkUrl)
          : [],
      },
      // Page-level per-city URL overrides (separate from packages[].cityLinks)
      mainLinks: normalizeMainLinks(mainLinks),
      otherVendors: processedOtherVendors,
      reviews: Array.isArray(reviews)
        ? reviews
            .map((r) => ({
              reviewerName: r.reviewerName?.trim() || '',
              reviewerContent: r.reviewerContent?.trim() || '',
              rating: typeof r.rating === 'number' ? Math.min(Math.max(r.rating, 1), 5) : 5,
              display: r.display !== undefined ? r.display : true,
              pageLocation: r.pageLocation || 'service',
            }))
            .filter((r) => r.reviewerName && r.reviewerContent)
        : [],
      topSearches: Array.isArray(topSearches)
        ? topSearches.map((ts) => ts?.trim()).filter(Boolean)
        : [],
      faqs: normalizeFaqs(faqs),
      ratingSchema: normalizeRatingSchema(ratingSchema, {
        itemName: basicInfo?.pageTitle?.trim() || '',
        description: seo?.metaDescription?.trim() || basicInfo?.h1Description?.trim() || '',
      }),
      pricingPackages: normalizePricingPackages(pricingPackages),
      packagesSectionTitle: resolvedPackagesSectionTitle,
      packagesSectionDescription: resolvedPackagesSectionDescription,
      services: normalizeServices(services),
      selectedServices: Array.isArray(selectedServices) ? selectedServices : [],
      packages: normalizePackages(resolvedPackages),
    });

    const savedServicePage = await servicePage.save();

    res.status(201).json({
      success: true,
      message: 'Service page created successfully',
      data: savedServicePage,
    });
  } catch (error) {
    console.error('Error creating service page:', error);

    if (error.name === 'ValidationError') {
      const errors = {};
      for (const field in error.errors) {
        errors[field] = error.errors[field].message;
      }

      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors,
      });
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists. Please use a unique value.`,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating service page',
      error: error.message,
    });
  }
};

/**
 * @desc    Get full service page data by slug URL from basicInfo
 * @route   GET /api/servicepages/slug/:slugUrl?cityId=<City._id>
 * @access  Public
 *
 * `cityId` is optional. When present:
 *   - each package's `exploreUrl` is resolved against packages[].cityLinks
 *     (falling back to linkedSlugUrl if no match)
 *   - `resolvedMainLink` is set if this page's own `mainLinks` has an
 *     entry for that city (page-level redirect target, separate concept
 *     from package-level explore links)
 */
export const getServicePageByBasicInfoSlug = async (req, res) => {
  try {
    const { slugUrl } = req.params;
    const { cityId } = req.query;

    if (!slugUrl || slugUrl === 'undefined' || slugUrl === 'null') {
      return res.status(400).json({
        success: false,
        message: 'Slug URL is required',
        data: null,
      });
    }

    console.log("Slug:", slugUrl, "CityId:", cityId || "(none)");

    const servicePage = await ServicePage.findOne({
      "basicInfo.slugUrl": slugUrl,
      "basicInfo.status": "Published",
    })
    .populate({
      path: "selectedServices",
      match: {
        active: true
      }
    });
    console.log(servicePage);

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: `No published service page found for slug "${slugUrl}"`,
        data: {
          slugUrl: slugUrl,
          hasServicePage: false,
        },
      });
    }

    // Resolve each package's effective "Explore Packages" URL for the
    // currently selected city. Falls back to linkedSlugUrl when the
    // package has no cityLinks entry for this city (or no cityId at all).
    const resolvedPackages = (servicePage.packages || []).map((pkg) => {
      const pkgObj = typeof pkg.toObject === 'function' ? pkg.toObject() : pkg;
      let exploreUrl = pkgObj.linkedSlugUrl || '';

      if (cityId && Array.isArray(pkgObj.cityLinks)) {
        const match = pkgObj.cityLinks.find(
          (link) => link.cityId?.toString() === cityId
        );
        if (match?.slugUrl) {
          exploreUrl = match.slugUrl;
        }
      }

      return { ...pkgObj, exploreUrl };
    });

    // Resolve this page's own page-level override for the selected city
    // (from mainLinks) — e.g. a generic page telling Bangalore visitors
    // to go to a completely different, Bangalore-specific ServicePage.
    let resolvedMainLink = null;
    if (cityId && Array.isArray(servicePage.mainLinks)) {
      const match = servicePage.mainLinks.find(
        (link) => link.cityId?.toString() === cityId
      );
      if (match?.slugUrl) {
        resolvedMainLink = match.slugUrl;
      }
    }

    const responseData = {
      basicInfo: {
        ...servicePage.basicInfo,
        location: servicePage.basicInfo?.location || null,
        slugUrl: servicePage.basicInfo?.slugUrl || slugUrl,
      },
      content: servicePage.content || {},
      gallery: servicePage.gallery || { sectionTitle: 'Gallery', images: [] },
      seo: servicePage.seo || {},
      services: servicePage.services || [],
      selectedServices: servicePage.selectedServices || [],
      packages: resolvedPackages,
      resolvedMainLink,
      blocks: servicePage.blocks || [],
      internalLinks: servicePage.internalLinks || {},
      otherVendors: servicePage.otherVendors || [],
      reviews: (servicePage.reviews || []).filter((review) => review.display === true),
      topSearches: servicePage.topSearches || [],
      faqs: normalizeFaqs(servicePage.faqs || []).filter((faq) => faq.display),
      ratingSchema: servicePage.ratingSchema || {},
      pricingPackages: servicePage.pricingPackages || {},
      packagesSection: servicePage.packagesSection || { title: '', description: '' },
      metadata: {
        id: servicePage._id,
        createdAt: servicePage.createdAt,
        updatedAt: servicePage.updatedAt,
        slug: {
          slugUrl: servicePage.basicInfo?.slugUrl || slugUrl,
          hasServicePage: true,
        },
        stats: {
          servicesCount: servicePage.services?.length || 0,
          packagesCount: servicePage.packages?.length || 0,
          blocksCount: servicePage.blocks?.length || 0,
          reviewsCount: servicePage.reviews?.length || 0,
          displayReviewsCount: servicePage.reviews?.filter((r) => r.display === true)?.length || 0,
          otherVendorsCount: servicePage.otherVendors?.length || 0,
          linkPairsCount: servicePage.internalLinks?.linkPairs?.length || 0,
          faqsCount: servicePage.faqs?.length || 0,
          averageRating:
            servicePage.reviews?.length > 0
              ? servicePage.reviews
                  .filter((r) => r.display === true && r.rating)
                  .reduce((sum, review) => sum + review.rating, 0) /
                servicePage.reviews.filter((r) => r.display === true && r.rating).length
              : 0,
        },
      },
    };

    res.status(200).json({
      success: true,
      message: `Service page data for slug "${slugUrl}" retrieved successfully`,
      data: responseData,
    });
  } catch (error) {
    console.log("========== SERVICE PAGE ERROR ==========");
    console.log(error);
    console.log(error.stack);

    return res.status(500).json({
        success: false,
        message: error.message,
        error,
    });
  }
};

/**
 * @desc    Get all service pages with pagination and filtering
 * @route   GET /api/servicepages
 * @access  Private
 */
export const getAllServicePages = async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const {
      page = 1,
      limit = 10,
      status,
      location,
      serviceCategory,
      search,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
      isFeatured,
    } = req.query;

    const filter = {};

    if (status) filter['basicInfo.status'] = status;
    if (location) filter['basicInfo.location'] = location;
    if (serviceCategory) filter['basicInfo.serviceCategory'] = serviceCategory;
    if (isFeatured !== undefined) filter['basicInfo.isFeatured'] = isFeatured === 'true';

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { 'basicInfo.pageTitle': { $regex: searchRegex } },
        { 'basicInfo.slugUrl': { $regex: searchRegex } },
        { 'basicInfo.h1Description': { $regex: searchRegex } },
        { 'basicInfo.location': { $regex: searchRegex } },
        { 'basicInfo.serviceCategory': { $regex: searchRegex } },
        { 'content.mainContent': { $regex: searchRegex } },
        { 'seo.metaTitle': { $regex: searchRegex } },
        { 'seo.metaDescription': { $regex: searchRegex } },
        { 'seo.focusedKeyword': { $regex: searchRegex } },
        { 'faqs.question': { $regex: searchRegex } },
        { 'faqs.answer': { $regex: searchRegex } },
      ];
    }

    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;

    if (pageNumber < 1 || pageSize < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters',
      });
    }

    const sort = {};
    const validSortFields = [
      'createdAt',
      'updatedAt',
      'basicInfo.pageTitle',
      'basicInfo.status',
      'basicInfo.location',
      'basicInfo.serviceCategory',
      'basicInfo.isFeatured',
    ];

    if (validSortFields.includes(sortBy)) {
      sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort['updatedAt'] = -1;
    }

    const servicePages = await ServicePage.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageSize)
      .select(
        '-content.mainContent -content.h3Headings -otherVendors -reviews -topSearches -faqs'
      )
      .lean();

    const processedServicePages = servicePages.map((page) => {
      const avgRating =
        page.reviews && page.reviews.length > 0
          ? page.reviews.reduce((sum, review) => sum + (review.rating || 0), 0) /
            page.reviews.length
          : 0;

      return {
        _id: page._id,
        basicInfo: {
          ...page.basicInfo,
          location: page.basicInfo?.location || '',
          bannerImage: page.basicInfo?.bannerImage || '',
          serviceCategory: page.basicInfo?.serviceCategory || '',
          priceRange: page.basicInfo?.priceRange || '',
          isFeatured: page.basicInfo?.isFeatured || false,
        },
        content: {
          mainContent: page.content?.mainContent
            ? `${page.content.mainContent.substring(0, 150)}...`
            : '',
          featuresCount: page.content?.features?.length || 0,
          benefitsCount: page.content?.benefits?.length || 0,
        },
        seo: page.seo || {},
        internalLinks: {
          linkPairsCount: page.internalLinks?.linkPairs?.length || 0,
        },
        stats: {
          reviewsCount: page.reviews?.length || 0,
          faqsCount: page.faqs?.length || 0,
          avgRating: parseFloat(avgRating.toFixed(1)),
        },
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
      };
    });

    const total = await ServicePage.countDocuments(filter);
    const totalPages = Math.ceil(total / pageSize);

    const categories = await ServicePage.distinct('basicInfo.serviceCategory', filter);
    const locations = await ServicePage.distinct('basicInfo.location', filter);

    res.status(200).json({
      success: true,
      message: 'Service pages fetched successfully',
      data: {
        servicePages: processedServicePages,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalItems: total,
          itemsPerPage: pageSize,
          hasNextPage: pageNumber < totalPages,
          hasPreviousPage: pageNumber > 1,
        },
        filters: {
          status: status || null,
          location: location || null,
          serviceCategory: serviceCategory || null,
          search: search || null,
          isFeatured: isFeatured || null,
        },
        filterOptions: {
          categories: categories.filter(Boolean),
          locations: locations.filter(Boolean),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching service pages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service pages',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single service page by ID
 * @route   GET /api/servicepages/:id
 * @access  Private
 */
export const getServicePageById = async (req, res) => {
  try {
    const { id } = req.params;
    const servicePage = await ServicePage.findById(id);

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service page fetched successfully',
      data: servicePage,
    });
  } catch (error) {
    console.error('Error fetching service page:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service page',
      error: error.message,
    });
  }
};

/**
 * @desc    Get service page by slug URL
 * @route   GET /api/servicepages/slug/:slug
 * @access  Public
 */
export const getServicePageBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const servicePage = await ServicePage.findOne({ 'basicInfo.slugUrl': slug });

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found',
      });
    }

    if (servicePage.basicInfo.status !== 'Published') {
      return res.status(403).json({
        success: false,
        message: 'This page is not published',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service page fetched successfully',
      data: servicePage,
    });
  } catch (error) {
    console.error('Error fetching service page by slug:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service page',
      error: error.message,
    });
  }
};

/**
 * @desc    Update service page by ID
 * @route   PUT /api/servicepages/:id
 * @access  Private
 */
export const updateServicePage = async (req, res) => {
  try {
    const { id } = req.params;
    let data;

    if (req.body && req.body.data) {
      try {
        data = JSON.parse(req.body.data);
      } catch (parseError) {
        return res.status(400).json({
          success: false,
          message: 'Invalid JSON data in form data',
        });
      }
    } else {
      data = req.body;
    }

    if (req.files) {
      if (Array.isArray(req.files)) {
        const filesObj = {};
        req.files.forEach((file) => {
          if (!filesObj[file.fieldname]) {
            filesObj[file.fieldname] = [];
          }
          filesObj[file.fieldname].push(file);
        });
        req.files = filesObj;
      }
    }

    const servicePage = await ServicePage.findById(id);
    console.log("UPDATE SERVICE ID:", id);
    console.log("UPDATE DATA:", JSON.stringify(data, null, 2));

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found',
      });
    }

    if (data.basicInfo) {
      if (data.basicInfo.slugUrl && data.basicInfo.slugUrl !== servicePage.basicInfo.slugUrl) {
        const existingPage = await ServicePage.findOne({ 'basicInfo.slugUrl': data.basicInfo.slugUrl });
        if (existingPage) {
          return res.status(400).json({
            success: false,
            message: 'Slug URL already exists. Please use a unique slug.',
          });
        }
      }
      servicePage.basicInfo = { ...servicePage.basicInfo, ...data.basicInfo };
    }

    if (data.content) {
      servicePage.content = {
        ...servicePage.content,
        ...data.content,
        mainDescription: cleanHtml(data.content.mainDescription || servicePage.content?.mainDescription),
      };
    }

    // Gallery — existing URLs replace as-is; new files uploaded and appended
    if (data.gallery) {
      const existingGalleryImages = Array.isArray(data.gallery.images)
        ? data.gallery.images
            .filter((img) => img?.url)
            .map((img) => ({ url: img.url, caption: img.caption?.trim() || '' }))
        : [];

      const uploadedGalleryImages = [];
      let galleryIndex = 0;
      let hasMoreGalleryFiles = true;

      while (hasMoreGalleryFiles) {
        const fileKey = `galleryImage${galleryIndex}`;
        if (req.files?.[fileKey]) {
          const file = Array.isArray(req.files[fileKey])
            ? req.files[fileKey][0]
            : req.files[fileKey];

          if (file) {
            try {
              const result = await uploadImageToCloudinary(
                file.buffer,
                'servicepage/gallery'
              );
              uploadedGalleryImages.push({
                url: result.secure_url,
                caption: req.body?.[`galleryCaption${galleryIndex}`] || '',
              });
            } catch (uploadError) {
              console.error(`Gallery image upload error at index ${galleryIndex}:`, uploadError);
            }
          }
          galleryIndex++;
        } else {
          hasMoreGalleryFiles = false;
        }
      }

      servicePage.gallery = {
        sectionTitle: data.gallery.sectionTitle?.trim() || servicePage.gallery?.sectionTitle || 'Gallery',
        images: [...existingGalleryImages, ...uploadedGalleryImages],
      };
    }

    if (data.seo) servicePage.seo = { ...servicePage.seo, ...data.seo };
    if (data.internalLinks) servicePage.internalLinks = data.internalLinks;

    // Page-level per-city URL overrides
    if (data.mainLinks) servicePage.mainLinks = normalizeMainLinks(data.mainLinks);

    if (data.otherVendors) servicePage.otherVendors = data.otherVendors;

    if (data.reviews) {
      servicePage.reviews = data.reviews.map(r => ({
        reviewerName: r.reviewerName?.trim() || "",
        reviewerContent: r.reviewerContent?.trim() || "",
        rating: Number(r.rating) || 5,
        display: r.display ?? true,
        pageLocation: r.pageLocation || "service",
      }));
    }

    if (data.topSearches) servicePage.topSearches = data.topSearches;
    if (data.faqs) servicePage.faqs = normalizeFaqs(data.faqs);
    if (data.ratingSchema) servicePage.ratingSchema = normalizeRatingSchema(data.ratingSchema);
    if (data.pricingPackages) servicePage.pricingPackages = normalizePricingPackages(data.pricingPackages);

    if (data.services)
      servicePage.services = normalizeServices(data.services);

    if (Array.isArray(data.selectedServices)) {
      servicePage.selectedServices = data.selectedServices.map(
        (service) =>
          typeof service === "object"
            ? service._id
            : service
      );
    }

    // Legacy/direct fields — still respected if sent directly
    if (data.packagesSectionTitle !== undefined)
      servicePage.packagesSectionTitle = data.packagesSectionTitle?.trim() || '';

    if (data.packagesSectionDescription !== undefined)
      servicePage.packagesSectionDescription = data.packagesSectionDescription?.trim() || '';

    if (data.packages)
      servicePage.packages = normalizePackages(data.packages);

    // Event Packages tab (admin-facing label "Service Cards") — this is
    // what the admin form actually sends. Takes priority over the
    // legacy fields above if both are present.
    if (data.eventPackages) {
      if (Array.isArray(data.eventPackages.packages)) {
        servicePage.packages = normalizePackages(data.eventPackages.packages);
      }
      if (data.eventPackages.sectionTitle !== undefined || data.eventPackages.description !== undefined) {
        servicePage.packagesSection = {
          title: data.eventPackages.sectionTitle?.trim() || servicePage.packagesSection?.title || '',
          description: data.eventPackages.description?.trim() || servicePage.packagesSection?.description || '',
        };
      }
    }

    // Banner file (update path previously didn't handle this at all)
    if (req.files?.bannerImage) {
      const bannerFile = Array.isArray(req.files.bannerImage)
        ? req.files.bannerImage[0]
        : req.files.bannerImage;

      if (bannerFile) {
        try {
          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            'servicepage/banners'
          );
          servicePage.basicInfo.bannerImage = result.secure_url;
        } catch (uploadError) {
          console.error('Banner image upload error on update:', uploadError);
        }
      }
    }

    const updatedServicePage = await servicePage.save();

    // Notify phozt-next to drop its cached page for this slug so the
    // update shows up immediately instead of waiting for the 60s ISR window
    try {
      const revalidateUrl =
        process.env.NEXTJS_REVALIDATE_URL || 'https://phozt.com/api/revalidate';

      await fetch(revalidateUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': process.env.REVALIDATE_SECRET,
        },
        body: JSON.stringify({
          slugUrl: updatedServicePage.basicInfo.slugUrl,
        }),
      });
    } catch (revalidateError) {
      // Don't fail the update if revalidation fails — the 60s ISR
      // fallback will still pick up the change on its own.
      console.error('Revalidation call failed:', revalidateError.message);
    }

    res.status(200).json({
      success: true,
      message: 'Service page updated successfully',
      data: updatedServicePage,
    });
  } catch (error) {
    console.error("========== UPDATE SERVICE PAGE ERROR ==========");
    console.error(error);
    console.error(error.stack);

    if (error.errors) {
      console.log(error.errors);
    }

    return res.status(500).json({
      success: false,
      message: error.message,
      error,
    });
  }
};

/**
 * @desc    Delete service page by ID
 * @route   DELETE /api/servicepages/:id
 * @access  Private
 */
export const deleteServicePage = async (req, res) => {
  try {
    const { id } = req.params;
    const servicePage = await ServicePage.findByIdAndDelete(id);

    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service page deleted successfully',
      data: { id },
    });
  } catch (error) {
    console.error('Error deleting service page:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting service page',
      error: error.message,
    });
  }
};

/**
 * @desc    Add a review to a service page
 * @route   POST /api/servicepages/:id/reviews
 * @access  Public / Private
 */
export const addServiceReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewerName, reviewerContent, rating, pageLocation } = req.body;

    if (!reviewerName || !reviewerContent) {
      return res.status(400).json({
        success: false,
        message: 'Reviewer name and content are required',
      });
    }

    const servicePage = await ServicePage.findById(id);
    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found',
      });
    }

    const newReview = {
      reviewerName: reviewerName.trim(),
      reviewerContent: reviewerContent.trim(),
      rating: typeof rating === 'number' ? Math.min(Math.max(rating, 1), 5) : 5,
      display: true,
      pageLocation: pageLocation || 'service',
    };

    servicePage.reviews.push(newReview);
    await servicePage.save();

    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      data: newReview,
    });
  } catch (error) {
    console.error('Error adding service review:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review',
      error: error.message,
    });
  }
};

/**
 * @desc    Bulk delete service pages by IDs
 * @route   DELETE /api/servicepages/bulk
 * @access  Private
 */
export const bulkDeleteServicePages = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of service page IDs to delete',
      });
    }

    const result = await ServicePage.deleteMany({ _id: { $in: ids } });

    res.status(200).json({
      success: true,
      message: `${result.deletedCount} service page(s) deleted successfully`,
      data: {
        deletedCount: result.deletedCount,
      },
    });
  } catch (error) {
    console.error('Error bulk deleting service pages:', error);
    res.status(500).json({
      success: false,
      message: 'Error bulk deleting service pages',
      error: error.message,
    });
  }
};

/**
 * Delete a review from a Service Page
 * ROUTE: DELETE /api/pages/service/:id/reviews/:reviewId
 */
export const deleteServiceReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;

    const updatedPage = await ServicePage.findByIdAndUpdate(
      id,
      {
        $pull: {
          reviews: { _id: reviewId }
        }
      },
      { new: true }
    );

    if (!updatedPage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
      data: updatedPage,
    });
  } catch (error) {
    console.error('Error deleting service review:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete review',
    });
  }
};

/**
 * @desc    Search published service pages by title/description/keywords,
 *          ranked by relevance (powers the Hero search bar type-ahead)
 * @route   GET /api/servicepages/search
 * @access  Public
 */
export const searchServicePages = async (req, res) => {
  try {
    const { query = '', page = 1, limit = 10 } = req.query;
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      return res.status(200).json({
        success: true,
        message: 'Search query is empty',
        data: [],
      });
    }

    const escapedQuery = trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const looseRegex = new RegExp(escapedQuery, 'i');

    const filter = {
      'basicInfo.status': 'Published',
      $or: [
        { 'basicInfo.pageTitle': looseRegex },
        { 'basicInfo.h1Description': looseRegex },
        { 'seo.metaTitle': looseRegex },
        { 'seo.focusedKeyword': looseRegex },
        { topSearches: looseRegex },
      ],
    };

    const candidates = await ServicePage.find(filter)
      .select(
        'basicInfo.pageTitle basicInfo.slugUrl basicInfo.bannerImage basicInfo.h1Description topSearches seo.focusedKeyword'
      )
      .limit(50)
      .lean();

    const queryLower = trimmedQuery.toLowerCase();

    const scorePage = (page) => {
      const title = (page?.basicInfo?.pageTitle || '').toLowerCase();
      const keyword = (page?.seo?.focusedKeyword || '').toLowerCase();
      const topSearchesLower = (page?.topSearches || []).map((t) =>
        (t || '').toLowerCase()
      );

      if (title === queryLower) return 100;
      if (title.startsWith(queryLower)) return 80;
      if (title.includes(queryLower)) return 60;
      if (keyword.includes(queryLower)) return 40;
      if (topSearchesLower.some((t) => t.includes(queryLower))) return 30;
      return 10;
    };

    const ranked = candidates
      .map((page) => ({ page, score: scorePage(page) }))
      .sort((a, b) => b.score - a.score)
      .map(({ page }) => page);

    const pageNumber = Math.max(parseInt(page) || 1, 1);
    const pageSize = Math.max(parseInt(limit) || 10, 1);
    const start = (pageNumber - 1) * pageSize;
    const paginated = ranked.slice(start, start + pageSize);

    res.status(200).json({
      success: true,
      message: 'Search results fetched successfully',
      data: paginated,
      pagination: {
        currentPage: pageNumber,
        totalItems: ranked.length,
        itemsPerPage: pageSize,
        totalPages: Math.ceil(ranked.length / pageSize),
      },
    });
  } catch (error) {
    console.error('Error searching service pages:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching service pages',
      error: error.message,
    });
  }
};
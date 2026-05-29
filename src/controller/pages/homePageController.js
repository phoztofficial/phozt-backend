


import HomePage from '../../model/homePageModel.js';
import City from '../../model/cityModel.js';
import Event from '../../model/eventModel.js';
import { uploadImageToCloudinary } from '../../config/cloudinaryUpload.js';

const clampNumber = (value, min, max, fallback = null) => {
  if (value === '' || value === null || value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, min), max);
};

const normalizeFaqs = (faqs = []) =>
  Array.isArray(faqs)
    ? faqs
      .map((faq, index) => ({
        question: faq?.question?.trim() || '',
        answer: faq?.answer?.trim() || '',
        display: faq?.display !== undefined ? Boolean(faq.display) : true,
        sortOrder: Number.isFinite(Number(faq?.sortOrder)) ? Number(faq.sortOrder) : index,
      }))
      .filter((faq) => faq.question && faq.answer)
      .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

const normalizeRatingSchema = (ratingSchema = {}, defaults = {}) => ({
  enabled: ratingSchema?.enabled !== undefined ? Boolean(ratingSchema.enabled) : true,
  schemaType: ratingSchema?.schemaType || defaults.schemaType || 'LocalBusiness',
  itemName: ratingSchema?.itemName?.trim() || defaults.itemName || '',
  description: ratingSchema?.description?.trim() || defaults.description || '',
  ratingValue: clampNumber(ratingSchema?.ratingValue, 1, 5, null),
  reviewCount: clampNumber(ratingSchema?.reviewCount, 0, Number.MAX_SAFE_INTEGER, null),
  bestRating: clampNumber(ratingSchema?.bestRating, 1, 5, 5),
  worstRating: clampNumber(ratingSchema?.worstRating, 1, 5, 1),
});

/**
 * @desc    Create a new homepage
 * @route   POST /api/homepages
 * @access  Private
 */
export const createHomePage = async (req, res) => {
  try {
    // ADD THIS CRITICAL FILE PARSING LOGIC
    if (req.files && Array.isArray(req.files)) {
      const filesObj = {};
      req.files.forEach(file => {
        if (!filesObj[file.fieldname]) {
          filesObj[file.fieldname] = [];
        }
        filesObj[file.fieldname].push(file);
      });
      req.files = filesObj;
    }

    let data;

    // Check if data is in req.body.data (when sent as FormData)
    if (req.body && req.body.data) {
      try {
        data = JSON.parse(req.body.data);
      } catch (parseError) {
        return res.status(400).json({
          success: false,
          message: 'Invalid JSON data in form data',
        });
      }
    } else if (
      req.body &&
      (req.body.basicInfo ||
        req.body.content ||
        req.body.seo ||
        req.body.blocks ||
        req.body.internalLinks ||
        req.body.otherVendors ||
        req.body.reviews ||
        req.body.topSearches ||
        req.body.faqs ||
        req.body.ratingSchema)
    ) {
      data = req.body;
    } else {
      return res.status(400).json({
        success: false,
        message: 'No data provided',
      });
    }

    // Destructure with defaults
    const {
      basicInfo = {},
      content = {},
      seo = {},
      blocks = [],
      internalLinks = {},
      otherVendors = [],
      reviews = [],
      topSearches = [],
      faqs = [],
      ratingSchema = {},
    } = data;

    // Initialize banner image URL
    let bannerImageUrl = basicInfo?.bannerImage || '';

    // Upload banner image if provided in FormData
    if (req.files?.bannerImage) {
      // FIX: Handle array format properly
      const bannerFile = Array.isArray(req.files.bannerImage)
        ? req.files.bannerImage[0]
        : req.files.bannerImage;

      if (bannerFile) {
        try {
          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            'homepage/banners'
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

    // Process blocks with image uploads
    const processedBlocks = [];
    if (Array.isArray(blocks)) {
      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        let imageUrl = block.imageUrl || '';

        const blockImageKey = `blockImage${i}`;
        if (req.files?.[blockImageKey]) {
          // FIX: Handle array format properly
          const blockFile = Array.isArray(req.files[blockImageKey])
            ? req.files[blockImageKey][0]
            : req.files[blockImageKey];

          if (blockFile) {
            try {
              const result = await uploadImageToCloudinary(
                blockFile.buffer,
                'homepage/blocks'
              );
              imageUrl = result.secure_url;
            } catch (uploadError) {
              // Continue without block image if upload fails
            }
          }
        }

        processedBlocks.push({
          serviceName: block.serviceName?.trim() || '',
          serviceDescription: block.serviceDescription?.trim() || '',
          linkPage: block.linkPage?.trim() || '',
          imageUrl: imageUrl,
        });
      }
    }

    // Process otherVendors with portfolio image uploads
    const processedOtherVendors = [];
    if (Array.isArray(otherVendors)) {
      for (let sectionIndex = 0; sectionIndex < otherVendors.length; sectionIndex++) {
        const section = otherVendors[sectionIndex];

        const processedSection = {
          title: section.title?.trim() || '',
          selectedService: section.selectedService?.trim() || '',
          searchQuery: section.searchQuery?.trim() || '',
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
              vendorSlug: vendor.vendorSlug?.trim() || '', // ADDED: Process vendorSlug
              services: Array.isArray(vendor.services)
                ? vendor.services.map((s) => s?.trim()).filter((s) => s)
                : [],
              portfolioImages: [],
              selected: vendor.selected || false,


              isPremium: vendor.isPremium || false, // Optional boolean, defaults to false
              registeredVendor: vendor.registeredVendor || null, // Optional ObjectId, defaults to null
            };

            // Keep existing image URLs
            const existingImageUrls = Array.isArray(vendor.portfolioImages)
              ? vendor.portfolioImages.filter(
                (img) => typeof img === 'string' && img.startsWith('http')
              )
              : [];

            // Upload new portfolio images
            const uploadedImageUrls = [];
            let imageIndex = 0;
            let hasMoreImages = true;

            while (hasMoreImages) {
              const imageKey = `otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}`;
              if (req.files?.[imageKey]) {
                // FIX: Handle array format properly
                const imageFile = Array.isArray(req.files[imageKey])
                  ? req.files[imageKey][0]
                  : req.files[imageKey];

                if (imageFile) {
                  try {
                    const result = await uploadImageToCloudinary(
                      imageFile.buffer,
                      'homepage/portfolio'
                    );
                    uploadedImageUrls.push(result.secure_url);
                  } catch (uploadError) {
                    // Continue without this image if upload fails
                  }
                }
                imageIndex++;
              } else {
                hasMoreImages = false;
              }
            }

            processedVendor.portfolioImages = [
              ...existingImageUrls,
              ...uploadedImageUrls,
            ];

            processedSection.vendors.push(processedVendor);
          }
        }

        processedOtherVendors.push(processedSection);
      }
    }

    // Check if slugUrl already exists
    if (basicInfo?.slugUrl) {
      const existingPage = await HomePage.findOne({
        'basicInfo.slugUrl': basicInfo.slugUrl,
      }).lean();

      if (existingPage) {
        return res.status(400).json({
          success: false,
          message: 'Slug URL already exists. Please use a unique slug.',
        });
      }
    }

    // Validate location if provided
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

    // Create content object with correct structure (KEEP NEW STRUCTURE)
    const contentObject = {
      mainHeading: content?.mainHeading?.trim() || '',
      mainTitle: content?.mainTitle?.trim() || '',
      mainDescription: content?.mainDescription?.trim() || '',
      subDescription: content?.subDescription?.trim() || '',
      sections: Array.isArray(content?.sections)
        ? content.sections.map((section) => ({
          heading: section?.heading?.trim() || '',
          paragraph: section?.paragraph?.trim() || '',
          points: Array.isArray(section?.points)
            ? section.points.map((p) => p?.trim()).filter(Boolean)
            : [],
        }))
        : [],
    };

    // Create new homepage with validated data
    const homePage = new HomePage({
      basicInfo: {
        pageTitle: basicInfo?.pageTitle?.trim() || '',
        slugUrl: basicInfo?.slugUrl?.trim() || '',
        h1Description: basicInfo?.h1Description?.trim() || '',
        status: basicInfo?.status || 'Draft',
        location: basicInfo?.location || null,
        bannerImage: bannerImageUrl,
      },
      content: contentObject,
      seo: {
        metaTitle: seo?.metaTitle?.trim() || '',
        metaDescription: seo?.metaDescription?.trim() || '',
        focusedKeyword: seo?.focusedKeyword?.trim() || '',
      },
      blocks: processedBlocks.filter((b) => b.serviceName),
      internalLinks: {
        linkPairs: Array.isArray(internalLinks?.linkPairs)
          ? internalLinks.linkPairs
            .map((pair) => ({
              blockName: pair.blockName?.trim() || '',
              linkUrl: pair.linkUrl?.trim() || '',
            }))
            .filter((pair) => pair.blockName || pair.linkUrl)
          : [],
      },
      otherVendors: processedOtherVendors,
      reviews: Array.isArray(reviews)
        ? reviews
          .map((r) => ({
            reviewerName: r.reviewerName?.trim() || '',
            reviewerContent: r.reviewerContent?.trim() || '',
            rating:
              typeof r.rating === 'number'
                ? Math.min(Math.max(r.rating, 1), 5)
                : 5,
            display: r.display !== undefined ? r.display : true,
            pageLocation: r.pageLocation || 'home',
          }))
          .filter((r) => r.reviewerName && r.reviewerContent)
        : [],
      topSearches: Array.isArray(topSearches)
        ? topSearches.map((ts) => ts?.trim()).filter((ts) => ts)
        : [],
      faqs: normalizeFaqs(faqs),
      ratingSchema: normalizeRatingSchema(ratingSchema, {
        itemName: basicInfo?.pageTitle?.trim() || '',
        description: seo?.metaDescription?.trim() || basicInfo?.h1Description?.trim() || '',
      }),
    });

    const savedHomePage = await homePage.save();

    res.status(201).json({
      success: true,
      message: 'Homepage created successfully',
      data: savedHomePage,
    });
  } catch (error) {
    // Handle validation errors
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

    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists. Please use a unique value.`,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating homepage',
      error: error.message,
    });
  }
};

// Add this helper function (keep only if you don't have it in your cloudinaryUpload.js file)
// Remove this if it already exists in cloudinaryUpload.js
const uploadBase64Image = async (base64String, folder = 'homepage') => {
  try {
    // Remove data URL prefix if present
    const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // Use the imported uploadImageToCloudinary function
    const result = await uploadImageToCloudinary(buffer, folder);
    return result.secure_url;
  } catch (error) {
    console.error('Error uploading Base64 image:', error);
    throw error;
  }
};

/**
 * @desc    Get all homepages with pagination and filtering
 * @route   GET /api/homepages
 * @access  Private
 */
export const getAllHomePages = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      location,
      search,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
    } = req.query;

    // Build filter object
    const filter = {};

    if (status) {
      filter['basicInfo.status'] = status;
    }

    // Filter by location (from basicInfo)
    if (location) {
      filter['basicInfo.location'] = location;
    }

    // Search across multiple fields
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { 'basicInfo.pageTitle': { $regex: searchRegex } },
        { 'basicInfo.slugUrl': { $regex: searchRegex } },
        { 'basicInfo.h1Description': { $regex: searchRegex } },
        { 'basicInfo.location': { $regex: searchRegex } },
        // ✅ FIXED: Use new field names
        { 'content.mainHeading': { $regex: searchRegex } },
        { 'content.mainTitle': { $regex: searchRegex } },
        { 'content.mainDescription': { $regex: searchRegex } },
        { 'seo.metaTitle': { $regex: searchRegex } },
        { 'seo.metaDescription': { $regex: searchRegex } },
        { 'seo.focusedKeyword': { $regex: searchRegex } },
        { 'internalLinks.blockName': { $regex: searchRegex } },
      ];
    }

    // Pagination
    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;

    // Validate pagination
    if (pageNumber < 1 || pageSize < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters',
      });
    }

    // Sorting
    const sort = {};
    const validSortFields = [
      'createdAt',
      'updatedAt',
      'basicInfo.pageTitle',
      'basicInfo.status',
      'basicInfo.location',
    ];

    if (validSortFields.includes(sortBy)) {
      let sortField = sortBy;
      if (sortBy.startsWith('basicInfo.')) {
        sortField = sortBy;
      }
      sort[sortField] = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort['updatedAt'] = -1;
    }

    // Get homepages with pagination
    const homepages = await HomePage.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageSize)
      .select(
        // ✅ FIXED: Exclude new field names, not old ones
        '-content.mainDescription -content.subDescription -content.sections -blocks.serviceDescription -otherVendors -reviews -topSearches'
      )
      .lean();

    // Format response
    const processedHomepages = homepages.map((page) => {
      // ✅ FIXED: Use new content structure
      const contentPreview = page.content?.mainDescription
        ? `${page.content.mainDescription.substring(0, 150)}...`
        : page.content?.mainHeading || '';

      return {
        _id: page._id,
        basicInfo: {
          ...page.basicInfo,
          location: page.basicInfo?.location || '',
          bannerImage: page.basicInfo?.bannerImage || '',
        },
        // ✅ FIXED: Return proper content structure
        content: {
          mainHeading: page.content?.mainHeading || '',
          mainTitle: page.content?.mainTitle || '',
          preview: contentPreview,
          sectionsCount: page.content?.sections?.length || 0,
        },
        seo: page.seo || {},
        blocks: page.blocks
          ? page.blocks.map((block) => ({
            serviceName: block.serviceName,
            imageUrl: block.imageUrl,
          }))
          : [],
        internalLinks: {
          linkPairsCount: page.internalLinks?.linkPairs?.length || 0,
        },
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
      };
    });

    // Get total count for pagination
    const total = await HomePage.countDocuments(filter);
    const totalPages = Math.ceil(total / pageSize);

    res.status(200).json({
      success: true,
      message: 'Homepages fetched successfully',
      data: {
        homepages: processedHomepages,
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
          search: search || null,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching homepages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching homepages',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single homepage by ID
 * @route   GET /api/homepages/:id
 * @access  Private
 */
export const getHomePageById = async (req, res) => {
  try {
    const { id } = req.params;

    const homePage = await HomePage.findById(id);

    if (!homePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Homepage fetched successfully',
      data: homePage,
    });
  } catch (error) {
    console.error('Error fetching homepage:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching homepage',
      error: error.message,
    });
  }
};

/**
 * @desc    Get homepage by slug URL
 * @route   GET /api/homepages/slug/:slug
 * @access  Public
 */
export const getHomePageBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const homePage = await HomePage.findOne({ 'basicInfo.slugUrl': slug });

    if (!homePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    // Only return published pages for public access
    if (homePage.basicInfo.status !== 'Published') {
      return res.status(403).json({
        success: false,
        message: 'This page is not published',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Homepage fetched successfully',
      data: homePage,
    });
  } catch (error) {
    console.error('Error fetching homepage by slug:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching homepage',
      error: error.message,
    });
  }
};

/**
 * @desc    Get homepage by location name (from basicInfo.location)
 * @route   GET /api/homepages/location/:location
 * @access  Public
 */
/**
 * @desc    Get homepage by location (accepts city ID or location name)
 * @route   GET /api/homepages/location/:location
 * @access  Public
 */
export const getHomePageByLocation = async (req, res) => {
  try {
    console.log('=== GET HOMEPAGE BY LOCATION REQUEST START ===');
    console.log('1. Full Request URL:', req.originalUrl);

    // Support both parameter names: location or cityId
    let location = req.params.location || req.params.cityId;

    console.log('2. Final location value:', location);

    // Validate location parameter
    if (
      !location ||
      location === 'undefined' ||
      location === 'null' ||
      location.trim() === ''
    ) {
      return res.status(400).json({
        success: false,
        message: 'Location/City ID is required',
        data: null,
      });
    }

    console.log('3. Location validated:', location);

    // Check if it's a valid MongoDB ObjectId (24 hex characters)
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(location);
    console.log('4. Is ObjectId?', isObjectId);

    let query;
    let searchType = 'direct';
    let cityInfo = null;

    // First, always try to find homepage with the exact location value (could be ID or name)
    const directQuery = {
      $or: [
        { 'basicInfo.location': location }, // Exact match
        { 'basicInfo.location': { $regex: new RegExp(`^${location}$`, 'i') } }, // Case-insensitive
      ],
      'basicInfo.status': 'Published',
    };

    console.log('5. Trying direct search with location:', location);
    console.log('6. Direct query:', JSON.stringify(directQuery));

    let homePage = await HomePage.findOne(directQuery).lean();

    if (homePage) {
      console.log('7. Homepage found via direct search!');
      searchType = 'direct';
    } else if (isObjectId) {
      // If direct search fails and it's an ObjectId, try to find city and search by city name
      console.log('8. Direct search failed, trying city name lookup...');

      try {
        // Find the city by ID
        const city = await City.findById(location)
          .select('name cityName slug status')
          .lean();

        if (city) {
          console.log('9. City found:', city);
          cityInfo = city;

          // Get the city name (prefer cityName, fallback to name)
          const cityName = city.cityName || city.name;
          console.log('10. City name extracted:', cityName);

          if (cityName) {
            // Search for homepage using the city name
            const cityNameQuery = {
              $or: [
                { 'basicInfo.location': cityName }, // Exact match
                {
                  'basicInfo.location': {
                    $regex: new RegExp(`^${cityName}$`, 'i'),
                  },
                }, // Case-insensitive
              ],
              'basicInfo.status': 'Published',
            };

            console.log('11. Searching with city name:', cityName);
            console.log('12. City name query:', JSON.stringify(cityNameQuery));

            homePage = await HomePage.findOne(cityNameQuery).lean();

            if (homePage) {
              console.log('13. Homepage found via city name!');
              searchType = 'cityIdToName';
            }
          }
        }
      } catch (cityError) {
        console.error('14. Error in city lookup:', cityError);
      }
    }

    // If still no homepage found
    if (!homePage) {
      console.log('15. No homepage found after all search attempts');
      const responseData = {
        location: location,
        isObjectId: isObjectId,
        hasHomepage: false,
        searchType: searchType,
        searchAttempts: ['direct', isObjectId ? 'cityNameLookup' : 'N/A'],
        timestamp: new Date().toISOString(),
      };

      // Add city info if we have it
      if (cityInfo) {
        responseData.cityInfo = cityInfo;
      }

      return res.status(200).json({
        success: true,
        message: `No published homepage found for "${location}"`,
        data: responseData,
      });
    }

    console.log(`16. Homepage found via ${searchType}!`);
    console.log('17. Homepage ID:', homePage._id);
    console.log('18. Homepage location value:', homePage.basicInfo?.location);
    console.log('19. Homepage status:', homePage.basicInfo?.status);

    // Format the response
    const responseData = {
      // Basic Info
      basicInfo: homePage.basicInfo || {},

      // Content
      content: homePage.content || {},

      // SEO
      seo: homePage.seo || {},

      // Blocks/Services
      blocks: homePage.blocks || [],

      // Internal Links
      internalLinks: homePage.internalLinks || {},

      // Other Vendors
      otherVendors: homePage.otherVendors || [],

      // Reviews
      reviews: homePage.reviews || [],

      // Top Searches
      topSearches: homePage.topSearches || [],

      // FAQs
      faqs: normalizeFaqs(homePage.faqs || []).filter((faq) => faq.display),

      // Rating Schema
      ratingSchema: homePage.ratingSchema || {},

      // Metadata
      metadata: {
        id: homePage._id,
        createdAt: homePage.createdAt,
        updatedAt: homePage.updatedAt,

        // Location Info
        location: {
          identifier: location,
          storedValue: homePage.basicInfo?.location || 'Unknown',
          hasHomepage: true,
          isObjectId: isObjectId,
          searchType: searchType,
        },

        // City Info (if available)
        cityInfo: cityInfo,

        // Stats
        stats: {
          blocksCount: homePage.blocks?.length || 0,
          reviewsCount: homePage.reviews?.length || 0,
          otherVendorsCount: homePage.otherVendors?.length || 0,
          linkPairsCount: homePage.internalLinks?.linkPairs?.length || 0,
          topSearchesCount: homePage.topSearches?.length || 0,
          faqsCount: homePage.faqs?.length || 0,
        },
      },
    };

    console.log('20. Response data prepared successfully');

    // Return successful response
    return res.status(200).json({
      success: true,
      message: `Homepage data retrieved successfully`,
      data: responseData,
    });
  } catch (error) {
    console.error('Error in getHomePageByLocation:', error);

    return res.status(500).json({
      success: false,
      message:
        'Internal server error while fetching location-specific homepage',
      error: error.message,
      data: null,
    });
  }
};

/**
 * @desc    Update homepage by ID
 * @route   PUT /api/homepages/:id
 * @access  Private
 */
/**
 * @desc    Update homepage by ID
 * @route   PUT /api/homepages/:id
 * @access  Private
 */
/**
 * @desc    Update homepage by ID
 * @route   PUT /api/homepages/:id
 * @access  Private
 */
export const updateHomePage = async (req, res) => {
  try {
    const { id } = req.params;

    // ADD THIS CRITICAL FILE PARSING LOGIC
    if (req.files && Array.isArray(req.files)) {
      const filesObj = {};
      req.files.forEach(file => {
        if (!filesObj[file.fieldname]) {
          filesObj[file.fieldname] = [];
        }
        filesObj[file.fieldname].push(file);
      });
      req.files = filesObj;
    }

    let data;

    // Parse data from FormData or use direct JSON
    if (req.body && req.body.data) {
      try {
        data = JSON.parse(req.body.data);
      } catch (parseError) {
        return res.status(400).json({
          success: false,
          message: 'Invalid JSON data in form data',
        });
      }
    } else if (
      req.body &&
      (req.body.basicInfo ||
        req.body.content ||
        req.body.seo ||
        req.body.blocks ||
        req.body.internalLinks ||
        req.body.otherVendors ||
        req.body.reviews ||
        req.body.topSearches ||
        req.body.faqs ||
        req.body.ratingSchema)
    ) {
      data = req.body;
    } else {
      return res.status(400).json({
        success: false,
        message: 'No data provided',
      });
    }

    // Check if homepage exists
    const existingHomePage = await HomePage.findById(id);
    if (!existingHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    // Destructure with defaults
    const {
      basicInfo = {},
      content = {},
      seo = {},
      blocks = existingHomePage.blocks,
      internalLinks = existingHomePage.internalLinks,
      otherVendors = existingHomePage.otherVendors,
      reviews = existingHomePage.reviews,
      topSearches = existingHomePage.topSearches,
      faqs = existingHomePage.faqs,
      ratingSchema = existingHomePage.ratingSchema,
    } = data;

    // Handle banner image upload if provided
    let bannerImageUrl = existingHomePage.basicInfo.bannerImage;

    if (req.files?.bannerImage) {
      // FIX: Handle array format properly
      const bannerFile = Array.isArray(req.files.bannerImage)
        ? req.files.bannerImage[0]
        : req.files.bannerImage;

      if (bannerFile) {
        try {
          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            'homepage/banners'
          );
          bannerImageUrl = result.secure_url;
        } catch (uploadError) {
          return res.status(400).json({
            success: false,
            message: 'Failed to upload banner image',
          });
        }
      }
    } else if (
      basicInfo?.bannerImage &&
      basicInfo.bannerImage !== existingHomePage.basicInfo.bannerImage
    ) {
      // Handle Base64 images or direct URLs
      if (basicInfo.bannerImage.startsWith('data:image/')) {
        try {
          const result = await uploadBase64Image(
            basicInfo.bannerImage,
            'homepage/banners'
          );
          bannerImageUrl = result;
        } catch (uploadError) {
          // Keep existing banner if upload fails
        }
      } else {
        bannerImageUrl = basicInfo.bannerImage;
      }
    }

    // Process blocks with image uploads for update
    let processedBlocks = blocks;
    if (Array.isArray(blocks) && req.files) {
      processedBlocks = [...blocks];

      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        const blockImageKey = `blockImage${i}`;

        if (req.files?.[blockImageKey]) {
          // FIX: Handle array format properly
          const blockFile = Array.isArray(req.files[blockImageKey])
            ? req.files[blockImageKey][0]
            : req.files[blockImageKey];

          if (blockFile) {
            try {
              const result = await uploadImageToCloudinary(
                blockFile.buffer,
                'homepage/blocks'
              );
              processedBlocks[i] = {
                ...processedBlocks[i],
                imageUrl: result.secure_url,
              };
            } catch (uploadError) {
              // Continue without updating block image
            }
          }
        } else if (block.imageUrl && block.imageUrl.startsWith('data:image/')) {
          try {
            const result = await uploadBase64Image(
              block.imageUrl,
              'homepage/blocks'
            );
            processedBlocks[i] = {
              ...processedBlocks[i],
              imageUrl: result,
            };
          } catch (uploadError) {
            // Continue without updating block image
          }
        }
      }
    }

  // Process otherVendors with portfolio image uploads for update
let processedOtherVendors = otherVendors;
if (Array.isArray(otherVendors)) {
  processedOtherVendors = [];

  for (let sectionIndex = 0; sectionIndex < otherVendors.length; sectionIndex++) {
    const section = otherVendors[sectionIndex];

    const processedSection = {
      title: section.title?.trim() || '',
      selectedService: section.selectedService?.trim() || '',
      searchQuery: section.searchQuery?.trim() || '',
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
          // ADD THESE TWO FIELDS
          isPremium: vendor.isPremium || false,
          registeredVendor: vendor.registeredVendor?.trim() || '',
          services: Array.isArray(vendor.services)
            ? vendor.services.map((s) => s?.trim()).filter((s) => s)
            : [],
          portfolioImages: [],
          selected: vendor.selected || false,
        };

        // Keep existing image URLs
        const existingImageUrls = Array.isArray(vendor.portfolioImages)
          ? vendor.portfolioImages.filter(
              (img) => typeof img === 'string' && img.startsWith('http')
            )
          : [];

        // Process new uploaded portfolio images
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
                  'homepage/portfolio'
                );
                uploadedImageUrls.push(result.secure_url);
              } catch (uploadError) {
                // Continue without this image
              }
            }
            imageIndex++;
          } else {
            hasMoreImages = false;
          }
        }

        processedVendor.portfolioImages = [
          ...existingImageUrls,
          ...uploadedImageUrls,
        ];

        processedSection.vendors.push(processedVendor);
      }
    }

    processedOtherVendors.push(processedSection);
  }
}

    // Check for duplicate slug if slug is being updated
    if (
      basicInfo?.slugUrl &&
      basicInfo.slugUrl !== existingHomePage.basicInfo.slugUrl
    ) {
      const duplicateSlug = await HomePage.findOne({
        'basicInfo.slugUrl': basicInfo.slugUrl,
        _id: { $ne: id },
      });

      if (duplicateSlug) {
        return res.status(400).json({
          success: false,
          message: 'Slug URL already exists. Please use a unique slug.',
        });
      }
    }

    // Prepare update data
    const updateData = {};

    // Update basicInfo
    if (basicInfo) {
      updateData.basicInfo = {
        ...existingHomePage.basicInfo.toObject(),
        pageTitle: basicInfo?.pageTitle?.trim() || existingHomePage.basicInfo.pageTitle,
        slugUrl: basicInfo?.slugUrl?.trim() || existingHomePage.basicInfo.slugUrl,
        h1Description: basicInfo?.h1Description?.trim() || existingHomePage.basicInfo.h1Description,
        status: basicInfo?.status || existingHomePage.basicInfo.status,
        location: basicInfo?.location || existingHomePage.basicInfo.location,
        bannerImage: bannerImageUrl,
      };
    }

    // Update content (KEEP NEW STRUCTURE)
    if (content && Object.keys(content).length > 0) {
      const existingContent = existingHomePage.content.toObject();
      const mergedContent = { ...existingContent };

      if (content.mainHeading !== undefined)
        mergedContent.mainHeading = content.mainHeading.trim();

      if (content.mainTitle !== undefined)
        mergedContent.mainTitle = content.mainTitle.trim();

      if (content.mainDescription !== undefined)
        mergedContent.mainDescription = content.mainDescription.trim();

      if (content.subDescription !== undefined)
        mergedContent.subDescription = content.subDescription.trim();

      if (content.sections !== undefined) {
        mergedContent.sections = Array.isArray(content.sections)
          ? content.sections.map((section) => ({
            heading: section?.heading?.trim() || '',
            paragraph: section?.paragraph?.trim() || '',
            points: Array.isArray(section?.points)
              ? section.points.map((p) => p?.trim()).filter(Boolean)
              : [],
          }))
          : existingContent.sections;
      }

      updateData.content = mergedContent;
      updateData.contentLastUpdated = new Date();
    }

    // Update SEO
    if (seo) {
      updateData.seo = {
        ...existingHomePage.seo.toObject(),
        metaTitle: seo?.metaTitle?.trim() || existingHomePage.seo.metaTitle,
        metaDescription: seo?.metaDescription?.trim() || existingHomePage.seo.metaDescription,
        focusedKeyword: seo?.focusedKeyword?.trim() || existingHomePage.seo.focusedKeyword,
      };
    }

    // Update blocks
    if (blocks !== undefined) {
      updateData.blocks = Array.isArray(processedBlocks)
        ? processedBlocks.map((b) => ({
          serviceName: b.serviceName?.trim() || '',
          serviceDescription: b.serviceDescription?.trim() || '',
          linkPage: b.linkPage?.trim() || '',
          imageUrl: b.imageUrl?.trim() || '',
        })).filter((b) => b.serviceName)
        : [];
    }

    // Update internal links
    if (internalLinks !== undefined) {
      updateData.internalLinks = {
        linkPairs: Array.isArray(internalLinks.linkPairs)
          ? internalLinks.linkPairs.map((pair) => ({
            blockName: pair.blockName?.trim() || '',
            linkUrl: pair.linkUrl?.trim() || '',
          })).filter((pair) => pair.blockName || pair.linkUrl)
          : [],
      };
    }

    // Update other vendors
    // Update other vendors
// Update other vendors
if (otherVendors !== undefined) {
  updateData.otherVendors = Array.isArray(processedOtherVendors)
    ? processedOtherVendors.map((ov) => ({
        title: ov.title?.trim() || '',
        selectedService: ov.selectedService?.trim() || '',
        searchQuery: ov.searchQuery?.trim() || '',
        vendors: Array.isArray(ov.vendors)
          ? ov.vendors.map((v) => ({
              studioName: v.studioName?.trim() || '',
              studioDescription: v.studioDescription?.trim() || '',
              eventLocation: v.eventLocation?.trim() || '',
              rating: v.rating?.trim() || '',
              pricing: v.pricing?.trim() || '',
              area: v.area?.trim() || '',
              vendorSlug: v.vendorSlug?.trim() || '',
              // ADD THESE TWO FIELDS HERE
              isPremium: v.isPremium || false,
              registeredVendor: v.registeredVendor?.trim() || '',
              services: Array.isArray(v.services)
                ? v.services.map((s) => s?.trim()).filter((s) => s)
                : [],
              portfolioImages: Array.isArray(v.portfolioImages)
                ? v.portfolioImages.filter((img) => img)
                : [],
              selected: v.selected || false,
            })).filter((v) => v.studioName || v.studioDescription)
          : [],
      })).filter((ov) => ov.title)
    : [];
}

    // Update reviews
    if (reviews !== undefined) {
      updateData.reviews = Array.isArray(reviews)
        ? reviews.map((r) => ({
          reviewerName: r.reviewerName?.trim() || '',
          reviewerContent: r.reviewerContent?.trim() || '',
          rating: typeof r.rating === 'number'
            ? Math.min(Math.max(r.rating, 1), 5)
            : 5,
          display: r.display !== undefined ? r.display : true,
          pageLocation: r.pageLocation || 'home',
        })).filter((r) => r.reviewerName && r.reviewerContent)
        : [];
    }

    // Update top searches
    if (topSearches !== undefined) {
      updateData.topSearches = Array.isArray(topSearches)
        ? topSearches.map((ts) => ts?.trim()).filter((ts) => ts)
        : [];
    }

    // Update FAQs
    if (faqs !== undefined) {
      updateData.faqs = normalizeFaqs(faqs);
    }

    // Update rating schema
    if (ratingSchema !== undefined) {
      updateData.ratingSchema = normalizeRatingSchema(ratingSchema, {
        itemName: updateData.basicInfo?.pageTitle || existingHomePage.basicInfo?.pageTitle || '',
        description:
          updateData.seo?.metaDescription ||
          existingHomePage.seo?.metaDescription ||
          updateData.basicInfo?.h1Description ||
          existingHomePage.basicInfo?.h1Description ||
          '',
      });
    }

    // Update the homepage
    const updatedHomePage = await HomePage.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: 'Homepage updated successfully',
      data: updatedHomePage,
    });
  } catch (error) {
    // Handle validation errors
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

    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists. Please use a unique value.`,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating homepage',
      error: error.message,
    });
  }
};

/**
 * @desc    Update homepage status
 * @route   PATCH /api/homepages/:id/status
 * @access  Private
 */
export const updateHomePageStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['Published', 'Draft', 'Inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status is required (Published, Draft, or Inactive)',
      });
    }

    const updatedHomePage = await HomePage.findByIdAndUpdate(
      id,
      { 'basicInfo.status': status },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    res.status(200).json({
      success: true,
      message: `Homepage status updated to ${status}`,
      data: updatedHomePage,
    });
  } catch (error) {
    console.error('Error updating homepage status:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating homepage status',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete homepage by ID
 * @route   DELETE /api/homepages/:id
 * @access  Private
 */
export const deleteHomePage = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedHomePage = await HomePage.findByIdAndDelete(id);

    if (!deletedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Homepage deleted successfully',
      data: deletedHomePage,
    });
  } catch (error) {
    console.error('Error deleting homepage:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting homepage',
      error: error.message,
    });
  }
};

// Helper function to upload Base64 image (add this if not already in your file)

/**
 * @desc    Update homepage status
 * @route   PATCH /api/homepages/:id/status
 * @access  Private
 */

/**
 * @desc    Delete homepage by ID
 * @route   DELETE /api/homepages/:id
 * @access  Private
 */

/**
 * @desc    Bulk delete homepages
 * @route   DELETE /api/homepages/bulk-delete
 * @access  Private
 */
export const bulkDeleteHomePages = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Array of IDs is required',
      });
    }

    const result = await HomePage.deleteMany({ _id: { $in: ids } });

    res.status(200).json({
      success: true,
      message: `${result.deletedCount} homepage(s) deleted successfully`,
      data: result,
    });
  } catch (error) {
    console.error('Error bulk deleting homepages:', error);
    res.status(500).json({
      success: false,
      message: 'Error bulk deleting homepages',
      error: error.message,
    });
  }
};

/**
 * @desc    Add a block to homepage WITH IMAGE UPLOAD
 * @route   POST /api/homepages/:id/blocks
 * @access  Private
 */

export const addBlock = async (req, res) => {
  try {
    const { id } = req.params;
    let { serviceName, serviceDescription, linkPage, imageUrl } = req.body;
    let finalImageUrl = imageUrl || '';

    // Check if image file exists in the request (uploading new image)
    if (req.file) {
      // Upload image to Cloudinary
      const upload = await uploadImageToCloudinary(req.file.buffer, 'blocks');
      finalImageUrl = upload.secure_url;
    }

    const updatedHomePage = await HomePage.findByIdAndUpdate(
      id,
      {
        $push: {
          blocks: {
            serviceName: serviceName || '',
            serviceDescription: serviceDescription || '',
            linkPage: linkPage || '',
            imageUrl: finalImageUrl,
          },
        },
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    const newBlock = updatedHomePage.blocks[updatedHomePage.blocks.length - 1];

    res.status(200).json({
      success: true,
      message: 'Block added successfully',
      data: newBlock,
    });
  } catch (error) {
    console.error('Error adding block:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding block',
      error: error.message,
    });
  }
};

/**
 * @desc    Update a block in homepage WITH IMAGE UPLOAD
 * @route   PUT /api/homepages/:id/blocks/:blockId
 * @access  Private
 */
export const updateBlock = async (req, res) => {
  try {
    const { id, blockId } = req.params;
    let updateData = { ...req.body };

    // Check if a new image file is uploaded
    if (req.file) {
      const upload = await uploadImageToCloudinary(req.file.buffer, 'blocks');
      updateData.imageUrl = upload.secure_url;
    }

    // Prepare the update object
    const setObject = {};
    if (updateData.serviceName !== undefined) {
      setObject['blocks.$.serviceName'] = updateData.serviceName;
    }
    if (updateData.serviceDescription !== undefined) {
      setObject['blocks.$.serviceDescription'] = updateData.serviceDescription;
    }
    if (updateData.linkPage !== undefined) {
      setObject['blocks.$.linkPage'] = updateData.linkPage;
    }
    if (updateData.imageUrl !== undefined) {
      setObject['blocks.$.imageUrl'] = updateData.imageUrl;
    }

    const updatedHomePage = await HomePage.findOneAndUpdate(
      { _id: id, 'blocks._id': blockId },
      {
        $set: setObject,
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage or block not found',
      });
    }

    const updatedBlock = updatedHomePage.blocks.id(blockId);

    res.status(200).json({
      success: true,
      message: 'Block updated successfully',
      data: updatedBlock,
    });
  } catch (error) {
    console.error('Error updating block:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating block',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete a block from homepage
 * @route   DELETE /api/homepages/:id/blocks/:blockId
 * @access  Private
 */
export const deleteBlock = async (req, res) => {
  try {
    const { id, blockId } = req.params;

    const updatedHomePage = await HomePage.findByIdAndUpdate(
      id,
      {
        $pull: {
          blocks: { _id: blockId },
        },
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Block deleted successfully',
      data: updatedHomePage.blocks,
    });
  } catch (error) {
    console.error('Error deleting block:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting block',
      error: error.message,
    });
  }
};

// Add review to homepage
export const addReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewerName, reviewerContent, rating, pageLocation, display } =
      req.body;

    const updatedHomePage = await HomePage.findByIdAndUpdate(
      id,
      {
        $push: {
          reviews: {
            reviewerName: reviewerName || '',
            reviewerContent: reviewerContent || '',
            rating: rating || 5,
            pageLocation: pageLocation || 'home',
            display: display !== undefined ? display : true,
          },
        },
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    const newReview =
      updatedHomePage.reviews[updatedHomePage.reviews.length - 1];

    res.status(200).json({
      success: true,
      message: 'Review added successfully',
      data: newReview,
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review',
      error: error.message,
    });
  }
};

// Update review in homepage
export const updateReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const updateData = req.body;

    const setObject = {};
    if (updateData.reviewerName !== undefined) {
      setObject['reviews.$.reviewerName'] = updateData.reviewerName;
    }
    if (updateData.reviewerContent !== undefined) {
      setObject['reviews.$.reviewerContent'] = updateData.reviewerContent;
    }
    if (updateData.rating !== undefined) {
      setObject['reviews.$.rating'] = updateData.rating;
    }
    if (updateData.pageLocation !== undefined) {
      setObject['reviews.$.pageLocation'] = updateData.pageLocation;
    }
    if (updateData.display !== undefined) {
      setObject['reviews.$.display'] = updateData.display;
    }

    const updatedHomePage = await HomePage.findOneAndUpdate(
      { _id: id, 'reviews._id': reviewId },
      {
        $set: setObject,
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage or review not found',
      });
    }

    const updatedReview = updatedHomePage.reviews.id(reviewId);

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview,
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review',
      error: error.message,
    });
  }
};

// Delete review from homepage
export const deleteReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;

    const updatedHomePage = await HomePage.findByIdAndUpdate(
      id,
      {
        $pull: {
          reviews: { _id: reviewId },
        },
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
      data: updatedHomePage.reviews,
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting review',
      error: error.message,
    });
  }
};

// Toggle review display status
export const toggleReviewDisplay = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const { display } = req.body;

    const updatedHomePage = await HomePage.findOneAndUpdate(
      { _id: id, 'reviews._id': reviewId },
      {
        $set: { 'reviews.$.display': display },
      },
      { new: true }
    );

    if (!updatedHomePage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage or review not found',
      });
    }

    const updatedReview = updatedHomePage.reviews.id(reviewId);

    res.status(200).json({
      success: true,
      message: `Review ${display ? 'displayed' : 'hidden'} successfully`,
      data: updatedReview,
    });
  } catch (error) {
    console.error('Error toggling review display:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review display',
      error: error.message,
    });
  }
};

/**
 * @desc    Get homepage statistics
 * @route   GET /api/homepages/stats
 * @access  Private
 */
export const getHomePageStats = async (req, res) => {
  try {
    const stats = await HomePage.aggregate([
      {
        $group: {
          _id: '$basicInfo.status',
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$count' },
          byStatus: {
            $push: {
              status: '$_id',
              count: '$count',
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          total: 1,
          byStatus: {
            $arrayToObject: {
              $map: {
                input: '$byStatus',
                as: 'item',
                in: {
                  k: '$$item.status',
                  v: '$$item.count',
                },
              },
            },
          },
        },
      },
    ]);

    const locationStats = await HomePage.aggregate([
      {
        $group: {
          _id: '$basicInfo.location',
          count: { $sum: 1 },
        },
      },
      {
        $match: {
          _id: { $ne: '', $exists: true },
        },
      },
      {
        $sort: { count: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    res.status(200).json({
      success: true,
      message: 'Statistics fetched successfully',
      data: {
        ...(stats[0] || { total: 0, byStatus: {} }),
        byLocation: locationStats.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        locationStats: locationStats,
      },
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message,
    });
  }
};

/**
 * @desc    Duplicate homepage
 * @route   POST /api/homepages/:id/duplicate
 * @access  Private
 */
export const duplicateHomePage = async (req, res) => {
  try {
    const { id } = req.params;

    const originalPage = await HomePage.findById(id);
    if (!originalPage) {
      return res.status(404).json({
        success: false,
        message: 'Homepage not found',
      });
    }

    // Create a duplicate with modified slug
    const duplicateData = originalPage.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;

    // Modify slug to indicate it's a duplicate
    duplicateData.basicInfo.slugUrl = `${duplicateData.basicInfo.slugUrl
      }-copy-${Date.now()}`;
    duplicateData.basicInfo.pageTitle = `${duplicateData.basicInfo.pageTitle} (Copy)`;
    duplicateData.basicInfo.status = 'Draft';

    const duplicatePage = new HomePage(duplicateData);
    await duplicatePage.save();

    res.status(201).json({
      success: true,
      message: 'Homepage duplicated successfully',
      data: duplicatePage,
    });
  } catch (error) {
    console.error('Error duplicating homepage:', error);
    res.status(500).json({
      success: false,
      message: 'Error duplicating homepage',
      error: error.message,
    });
  }
};



/**
 * @desc    Get vendor details by vendorSlug from any homepage
 * @route   GET /api/homepages/vendor/:vendorSlug
 * @access  Public
 */
export const getVendorBySlug = async (req, res) => {
  try {
    const { vendorSlug } = req.params;

    // Validate input
    if (!vendorSlug || typeof vendorSlug !== 'string' || vendorSlug.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Valid vendor slug is required',
      });
    }

    const cleanSlug = vendorSlug.trim();
    console.log(`Searching for vendor with slug: ${cleanSlug}`);

    // Find the homepage that contains this vendor
    const homePage = await HomePage.findOne({
      'otherVendors.vendors.vendorSlug': cleanSlug,
      'basicInfo.status': 'Published'
    }).lean(); // Use .lean() for better performance since we won't modify

    if (!homePage) {
      console.log(`No vendor found with slug: ${cleanSlug}`);
      return res.status(404).json({
        success: false,
        message: 'Vendor not found',
        slug: cleanSlug,
      });
    }

    // Find the specific vendor in the otherVendors array
    let foundVendor = null;
    let vendorSection = null;
    let vendorIndex = -1;
    let sectionIndex = -1;

    // Search through all otherVendors sections
    for (let i = 0; i < homePage.otherVendors.length; i++) {
      const section = homePage.otherVendors[i];
      if (section?.vendors) {
        for (let j = 0; j < section.vendors.length; j++) {
          const vendor = section.vendors[j];
          if (vendor?.vendorSlug === cleanSlug) {
            foundVendor = vendor;
            vendorSection = section;
            vendorIndex = j;
            sectionIndex = i;
            break;
          }
        }
        if (foundVendor) break;
      }
    }

    if (!foundVendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found in the data',
        slug: cleanSlug,
      });
    }

    // Get related vendors from the same section (excluding the current one)
    const relatedVendors = vendorSection?.vendors?.filter((v, idx) =>
      v && idx !== vendorIndex && v.vendorSlug
    ) || [];

    // Format the vendor data for response
    const vendorData = {
      vendor: {
        _id: foundVendor._id,  
        studioName: foundVendor.studioName || '',
        studioDescription: foundVendor.studioDescription || '',
        eventLocation: foundVendor.eventLocation || '',
        rating: foundVendor.rating || '',
        pricing: foundVendor.pricing || '',
        area: foundVendor.area || '',
        vendorSlug: foundVendor.vendorSlug || '',
        services: foundVendor.services || [],
        portfolioImages: foundVendor.portfolioImages || [],
        selected: foundVendor.selected || false,
        registeredVendor: foundVendor.registeredVendor || "", 
      },

      sectionInfo: {
        title: vendorSection?.title || '',
        selectedService: vendorSection?.selectedService || '',
        searchQuery: vendorSection?.searchQuery || '',
        sectionIndex,
      },

relatedVendors: relatedVendors.map(v => ({
  studioName: v.studioName || '',
  eventLocation: v.eventLocation || '',
  rating: v.rating || '',
  pricing: v.pricing || '',
  vendorSlug: v.vendorSlug || '',
  services: v.services?.slice(0, 3) || [],
  registeredVendor: foundVendor.registeredVendor || "", 
  // Add portfolioImages with at least one image or empty array
  portfolioImages: (v.portfolioImages && v.portfolioImages.length > 0) 
    ? [v.portfolioImages[0]] // Return only the first image
    : [], // Return empty array if no images
})),

      homepageContext: {
        id: homePage._id,
        pageTitle: homePage.basicInfo?.pageTitle || '',
        slugUrl: homePage.basicInfo?.slugUrl || '',
        location: homePage.basicInfo?.location || '',
      },

      metadata: {
        foundIn: 'HomePage',
        homepageId: homePage._id.toString(), // Convert to string to avoid serialization issues
        searchDate: new Date().toISOString(),
        totalRelatedVendors: relatedVendors.length,
      }
    };

    console.log(`Vendor found: ${foundVendor.studioName} (${cleanSlug})`);

    return res.status(200).json({
      success: true,
      message: 'Vendor details fetched successfully',
      data: vendorData,
    });

  } catch (error) {
    console.error('Error fetching vendor by slug:', error);

    // Check if it's a MongoDB CastError
    if (error.name === 'CastError' && error.path === '_id') {
      return res.status(400).json({
        success: false,
        message: 'Invalid ID format',
        error: 'The provided ID is not valid',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching vendor details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};




// EVENT CONTROLLERS
/**
 * @desc    Create a new event
 * @route   POST /api/pages/events
 * @access  Private
 */
export const createEvent = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Event name is required',
      });
    }

    const event = new Event({ name: name.trim() });
    await event.save();

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event,
    });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating event',
      error: error.message,
    });
  }
};

/**
 * @desc    Get all events
 * @route   GET /api/pages/events
 * @access  Public
 */
export const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching events',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single event by ID
 * @route   GET /api/pages/events/:id
 * @access  Public
 */
export const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching event',
      error: error.message,
    });
  }
};

/**
 * @desc    Update event
 * @route   PUT /api/pages/events/:id
 * @access  Private
 */
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Event name is required',
      });
    }

    const event = await Event.findByIdAndUpdate(
      id,
      { name: name.trim() },
      { new: true, runValidators: true }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: event,
    });
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating event',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete event
 * @route   DELETE /api/pages/events/:id
 * @access  Private
 */
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await Event.findByIdAndDelete(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting event',
      error: error.message,
    });
  }
};

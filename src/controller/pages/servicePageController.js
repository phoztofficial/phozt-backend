// [SERVER] controller/pages/servicePageController.js

import ServicePage from '../../model/servicePageModel.js';
import City from '../../model/cityModel.js';
import { uploadImageToCloudinary } from '../../config/cloudinaryUpload.js';
import mongoose from 'mongoose';
import sanitizeHtml from 'sanitize-html';

const clampNumber = (value, min, max, fallback = null) => {
  if (value === '' || value === null || value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, min), max);
};

// Sanitizes rich-text HTML coming from the admin's RichTextEditor before it's
// ever saved — allows only the tags the editor's toolbar can actually produce
// (bold, italic, lists, H2), strips everything else (scripts, styles, etc.)
const cleanHtml = (html) =>
  sanitizeHtml(html || '', {
    allowedTags: ['p', 'h2', 'strong', 'em', 'ul', 'ol', 'li', 'br'],
    allowedAttributes: {},
  });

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
  schemaType: ratingSchema?.schemaType || defaults.schemaType || 'Service',
  itemName: ratingSchema?.itemName?.trim() || defaults.itemName || '',
  description: ratingSchema?.description?.trim() || defaults.description || '',
  ratingValue: clampNumber(ratingSchema?.ratingValue, 1, 5, null),
  reviewCount: clampNumber(ratingSchema?.reviewCount, 0, Number.MAX_SAFE_INTEGER, null),
  bestRating: clampNumber(ratingSchema?.bestRating, 1, 5, 5),
  worstRating: clampNumber(ratingSchema?.worstRating, 1, 5, 1),
});

const normalizePricingPackages = (pricingPackages = {}) => ({
  sectionTitle: pricingPackages?.sectionTitle?.trim() || '',
  description: pricingPackages?.description?.trim() || '',
  packages: Array.isArray(pricingPackages?.packages)
    ? pricingPackages.packages
      .map((pkg) => ({
        title: pkg?.title?.trim() || '',
        subtitle: pkg?.subtitle?.trim() || '',
        priceRange: pkg?.priceRange?.trim() || '',
        buttonText: pkg?.buttonText?.trim() || 'BOOK NOW',
        rows: Array.isArray(pkg?.rows)
          ? pkg.rows
            .map((row) => ({
              label: row?.label?.trim() || '',
              values: Array.isArray(row?.values)
                ? row.values.map((value) => value?.trim()).filter(Boolean)
                : [],
            }))
            .filter((row) => row.label || row.values.length > 0)
          : [],
      }))
      .filter((pkg) => pkg.title || pkg.subtitle || pkg.priceRange || pkg.rows.length > 0)
    : [],
});

/**
 * @desc    Create a new service page
 * @route   POST /api/servicepages
 * @access  Private
 */
export const createServicePage = async (req, res) => {
  try {
    console.log('=== CREATE SERVICE PAGE REQUEST START ===');
    console.log('Request body keys:', Object.keys(req.body));

    // Check the structure of req.files
    console.log('Type of req.files:', typeof req.files);
    console.log('Is req.files an array?', Array.isArray(req.files));

    if (req.files) {
      console.log('All files received:');

      // Handle both array and object formats
      if (Array.isArray(req.files)) {
        console.log('Files are in array format:');
        req.files.forEach((file, index) => {
          console.log(`File ${index}:`, {
            fieldname: file.fieldname,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size
          });
        });

        // Convert array to object format for easier access
        const filesObj = {};
        req.files.forEach(file => {
          if (!filesObj[file.fieldname]) {
            filesObj[file.fieldname] = [];
          }
          filesObj[file.fieldname].push(file);
        });
        req.files = filesObj;
        console.log('Converted files to object format:', Object.keys(req.files));
      } else {
        // Already in object format
        console.log('Files are in object format:');
        Object.keys(req.files).forEach(key => {
          const fileArray = req.files[key];
          console.log(`- ${key}:`, Array.isArray(fileArray) ?
            fileArray.map(f => ({
              fieldname: f.fieldname,
              originalname: f.originalname,
              mimetype: f.mimetype,
              size: f.size
            })) :
            'Not an array'
          );
        });
      }
    }

    let data;

    // Check if data is in req.body.data (when sent as FormData)
    if (req.body && req.body.data) {
      console.log('Parsing data from req.body.data');
      try {
        data = JSON.parse(req.body.data);
      } catch (parseError) {
        console.error('Error parsing JSON data:', parseError);
        return res.status(400).json({
          success: false,
          message: 'Invalid JSON data in form data'
        });
      }
    }
    // If it's a regular JSON request without FormData
    else if (req.body && (req.body.basicInfo || req.body.pageTitle)) {
      console.log('Using req.body directly as data');
      data = req.body;
    }
    else {
      console.log('No data found in request');
      return res.status(400).json({
        success: false,
        message: 'No data provided'
      });
    }

    // Destructure with defaults - matching ServicePage model
    const {
      basicInfo = {},
      content = {},
      seo = {},
      internalLinks = {},
      otherVendors = [],
      reviews = [],
      topSearches = [],
      faqs = [],
      ratingSchema = {},
      pricingPackages = {}
    } = data;

    console.log('Content data received:', JSON.stringify(content, null, 2));
    console.log('OtherVendors data received:', JSON.stringify(otherVendors, null, 2));

    // Initialize banner image URL
    let bannerImageUrl = basicInfo?.bannerImage || '';

    // Upload banner image if provided in FormData
    if (req.files?.bannerImage) {
      // Get the first file (support both array and single file)
      const bannerFile = Array.isArray(req.files.bannerImage) ?
        req.files.bannerImage[0] : req.files.bannerImage;

      if (bannerFile) {
        try {
          console.log('Uploading banner image to Cloudinary...');
          console.log('Banner image file:', {
            name: bannerFile.originalname,
            type: bannerFile.mimetype,
            size: bannerFile.size
          });

          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            "servicepage/banners"
          );
          bannerImageUrl = result.secure_url;
          console.log('Banner image uploaded successfully:', bannerImageUrl);
        } catch (uploadError) {
          console.error('Banner image upload error:', uploadError);
          return res.status(400).json({
            success: false,
            message: 'Failed to upload banner image'
          });
        }
      }
    } else {
      console.log('No banner image found in files');
    }

    // Process content sections - NEW SECTION ADDED
    // NOTE: mainDescription and section.paragraph are HTML from the admin's
    // RichTextEditor — sanitized here before ever reaching the database.
    let processedContent = {
      mainHeading: '',
      mainTitle: '',
      mainDescription: '',
      subDescription: '',
      sections: []
    };

    // Process content if provided
    if (content) {
      console.log('\nProcessing content data...');

      // Process main content fields
      processedContent = {
        mainHeading: content?.mainHeading?.trim() || '',
        mainTitle: content?.mainTitle?.trim() || '',
        mainDescription: cleanHtml(content?.mainDescription),
        subDescription: content?.subDescription?.trim() || '',
        sections: []
      };

      // Process sections if provided
      if (Array.isArray(content?.sections)) {
        console.log(`Processing ${content.sections.length} content sections...`);

        for (let i = 0; i < content.sections.length; i++) {
          const section = content.sections[i];
          console.log(`Processing section ${i}:`, {
            heading: section.heading,
            paragraphLength: section.paragraph?.length || 0,
            pointsCount: section.points?.length || 0
          });

          const processedSection = {
            heading: section.heading?.trim() || '',
            paragraph: cleanHtml(section.paragraph),
            points: []
          };

          // Process points if provided
          if (Array.isArray(section.points)) {
            processedSection.points = section.points
              .map(point => point?.trim())
              .filter(point => point); // Remove empty points
          }

          // Only add section if it has content
          if (processedSection.heading || processedSection.paragraph || processedSection.points.length > 0) {
            processedContent.sections.push(processedSection);
          }
        }
      } else {
        console.log('No content sections found or sections is not an array');
      }
    }

    console.log('Processed content:', JSON.stringify(processedContent, null, 2));

    // Process otherVendors with portfolio image uploads
    const processedOtherVendors = [];
    if (Array.isArray(otherVendors)) {
      console.log(`\nProcessing ${otherVendors.length} other vendor sections...`);

      for (let sectionIndex = 0; sectionIndex < otherVendors.length; sectionIndex++) {
        const section = otherVendors[sectionIndex];
        console.log(`\nProcessing section ${sectionIndex}:`, {
          title: section.title,
          vendorCount: section.vendors?.length || 0
        });

        const processedSection = {
          title: section.title?.trim() || '',
          selectedService: section.selectedService?.trim() || '',
          searchQuery: section.searchQuery?.trim() || '',
          isMain: section.isMain || false,
          vendors: []
        };

        // Process vendors in this section
        if (Array.isArray(section.vendors)) {
          console.log(`Processing ${section.vendors.length} vendors in section ${sectionIndex}`);

          for (let vendorIndex = 0; vendorIndex < section.vendors.length; vendorIndex++) {
            const vendor = section.vendors[vendorIndex];
            console.log(`\nProcessing vendor ${vendorIndex} in section ${sectionIndex}:`, {
              studioName: vendor.studioName,
              portfolioImagesCount: vendor.portfolioImages?.length || 0
            });

            // In createServicePage function, find the vendor processing section (around line 250-260)
            const processedVendor = {
              studioName: vendor.studioName?.trim() || '',
              studioDescription: vendor.studioDescription?.trim() || '',
              eventLocation: vendor.eventLocation?.trim() || '',
              rating: vendor.rating?.trim() || '',
              pricing: vendor.pricing?.trim() || '',
              area: vendor.area?.trim() || '',
              vendorSlug: vendor.vendorSlug?.trim() || '',
              services: Array.isArray(vendor.services)
                ? vendor.services.map(s => s?.trim()).filter(s => s)
                : [],
              portfolioImages: [], // Will store uploaded URLs
              selected: vendor.selected || false,
              // ADD THESE TWO LINES
              isPremium: vendor.isPremium || false,
              registeredVendor: vendor.registeredVendor?.trim() || ''
            };

            // Process portfolio images for this vendor
            // First, check for existing image URLs (from edit mode)
            const existingImageUrls = Array.isArray(vendor.portfolioImages)
              ? vendor.portfolioImages.filter(img => typeof img === 'string' && img.startsWith('http'))
              : [];

            console.log(`- Vendor ${vendorIndex} has ${existingImageUrls.length} existing image URLs`);

            // Process new uploaded portfolio images
            const uploadedImageUrls = [];

            // Check for uploaded portfolio images for this vendor
            // The naming convention is: otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}
            let imageIndex = 0;
            let hasMoreImages = true;

            while (hasMoreImages) {
              const imageKey = `otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}`;

              if (req.files?.[imageKey]) {
                console.log(`- Found portfolio image ${imageIndex} for vendor ${vendorIndex} in section ${sectionIndex}`);

                // Get the first file (support both array and single file)
                const imageFile = Array.isArray(req.files[imageKey]) ?
                  req.files[imageKey][0] : req.files[imageKey];

                if (imageFile) {
                  try {
                    console.log(`- Uploading portfolio image ${imageIndex} to Cloudinary...`);
                    const result = await uploadImageToCloudinary(
                      imageFile.buffer,
                      "servicepage/portfolio"
                    );
                    uploadedImageUrls.push(result.secure_url);
                    console.log(`- Portfolio image ${imageIndex} uploaded successfully:`, result.secure_url);
                  } catch (uploadError) {
                    console.error(`- Portfolio image ${imageIndex} upload error:`, uploadError);
                    console.log(`- Continuing without portfolio image ${imageIndex}`);
                  }
                }

                imageIndex++;
              } else {
                // No more images found
                hasMoreImages = false;
                console.log(`- No more portfolio images found for vendor ${vendorIndex} after ${imageIndex} images`);
              }
            }

            // Combine existing URLs with newly uploaded URLs
            processedVendor.portfolioImages = [...existingImageUrls, ...uploadedImageUrls];
            console.log(`- Total portfolio images for vendor ${vendorIndex}: ${processedVendor.portfolioImages.length}`);

            // Add processed vendor to section
            processedSection.vendors.push(processedVendor);
          }
        }

        // Add processed section to result
        processedOtherVendors.push(processedSection);
      }
    } else {
      console.log('No otherVendors array found or otherVendors is not an array');
    }

    console.log('\nProcessed otherVendors:', JSON.stringify(processedOtherVendors, null, 2));

    // Check if slugUrl already exists
    if (basicInfo?.slugUrl) {
      const existingPage = await ServicePage.findOne({
        'basicInfo.slugUrl': basicInfo.slugUrl
      }).lean();

      if (existingPage) {
        return res.status(400).json({
          success: false,
          message: 'Slug URL already exists. Please use a unique slug.'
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
            message: 'Invalid location/city ID provided'
          });
        }
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: 'Invalid location format'
        });
      }
    }

    // Create new service page with validated data - matching UPDATED ServicePage model
    const servicePage = new ServicePage({
      basicInfo: {
        pageTitle: basicInfo?.pageTitle?.trim() || '',
        slugUrl: basicInfo?.slugUrl?.trim() || '',
        h1Description: basicInfo?.h1Description?.trim() || '',
        status: basicInfo?.status || 'Published',
        location: basicInfo?.location || '',
        bannerImage: bannerImageUrl
      },
      // UPDATED CONTENT STRUCTURE
      content: {
        mainHeading: processedContent.mainHeading,
        mainTitle: processedContent.mainTitle,
        mainDescription: processedContent.mainDescription,
        subDescription: processedContent.subDescription,
        sections: processedContent.sections
      },
      seo: {
        metaTitle: seo?.metaTitle?.trim() || '',
        metaDescription: seo?.metaDescription?.trim() || '',
        focusedKeyword: seo?.focusedKeyword?.trim() || ''
      },
      internalLinks: {
        linkPairs: Array.isArray(internalLinks?.linkPairs)
          ? internalLinks.linkPairs.map(pair => ({
            blockName: pair.blockName?.trim() || '',
            linkUrl: pair.linkUrl?.trim() || ''
          })).filter(pair => pair.blockName && pair.linkUrl)
          : []
      },
      otherVendors: processedOtherVendors,
      reviews: Array.isArray(reviews)
        ? reviews.map(r => ({
          reviewerName: r.reviewerName?.trim() || '',
          reviewerContent: r.reviewerContent?.trim() || '',
          rating: typeof r.rating === 'number' ? Math.min(Math.max(r.rating, 1), 5) : 5,
          display: r.display !== undefined ? r.display : true,
          pageLocation: r.pageLocation || 'service'
        })).filter(r => r.reviewerName && r.reviewerContent)
        : [],
      topSearches: Array.isArray(topSearches)
        ? topSearches.map(ts => ts?.trim()).filter(ts => ts)
        : [],
      faqs: normalizeFaqs(faqs),
      ratingSchema: normalizeRatingSchema(ratingSchema, {
        itemName: basicInfo?.pageTitle?.trim() || '',
        description: seo?.metaDescription?.trim() || basicInfo?.h1Description?.trim() || '',
      }),
      pricingPackages: normalizePricingPackages(pricingPackages)
    });

    console.log('\nSaving service page to database...');
    const savedServicePage = await servicePage.save();
    console.log('Service page saved successfully:', savedServicePage._id);

    res.status(201).json({
      success: true,
      message: 'Service page created successfully',
      data: savedServicePage
    });

    console.log('=== CREATE SERVICE PAGE REQUEST END ===');
  } catch (error) {
    console.error('Error creating service page:', error);
    console.error('Error stack:', error.stack);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = {};
      for (const field in error.errors) {
        errors[field] = error.errors[field].message;
      }

      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors
      });
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists. Please use a unique value.`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating service page',
      error: error.message
    });
  }
};


/**
 * @desc    Get all service pages with pagination and filtering
 * @route   GET /api/servicepages
 * @access  Private
 * 
 *
 */





/**
 * @desc    Get full service page data by slug URL from basicInfo
 * @route   GET /api/servicepages/slug/:slugUrl
 * @access  Public
 */


export const getServicePageByBasicInfoSlug = async (req, res) => {
  try {
    const { slugUrl } = req.params;

    // Validate slug parameter
    if (!slugUrl || slugUrl === 'undefined' || slugUrl === 'null') {
      return res.status(400).json({
        success: false,
        message: 'Slug URL is required',
        data: null
      });
    }

    console.log(`Fetching service page for slug: ${slugUrl}`);

    // Find service page by slugUrl in basicInfo
    const servicePage = await ServicePage.findOne({
      'basicInfo.slugUrl': slugUrl,
      'basicInfo.status': 'Published' // Only return published pages
    })
      .populate({
        path: 'basicInfo.location',
        model: 'City',
        select: 'name slug state country coordinates'
      })
      .lean();

    // If no service page found for this slug
    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: `No published service page found for slug "${slugUrl}"`,
        data: {
          slugUrl: slugUrl,
          hasServicePage: false
        }
      });
    }

    console.log(`Service page found for slug: ${slugUrl}`);

    // Format the response
    const responseData = {
      // Basic Info with populated location
      basicInfo: {
        ...servicePage.basicInfo,
        location: servicePage.basicInfo?.location || null,
        slugUrl: servicePage.basicInfo?.slugUrl || slugUrl
      },

      // Content
      content: servicePage.content || {},

      // SEO
      seo: servicePage.seo || {},

      // Services
      services: servicePage.services || [],

      // Blocks
      blocks: servicePage.blocks || [],

      // Internal Links
      internalLinks: servicePage.internalLinks || {},

      // Other Vendors
      otherVendors: servicePage.otherVendors || [],

      // Reviews (only displayable ones)
      reviews: (servicePage.reviews || []).filter(review => review.display === true),

      // Top Searches
      topSearches: servicePage.topSearches || [],

      // FAQs
      faqs: normalizeFaqs(servicePage.faqs || []).filter(faq => faq.display),

      // Rating Schema
      ratingSchema: servicePage.ratingSchema || {},

      // Pricing Packages
      pricingPackages: servicePage.pricingPackages || {},

      // Metadata
      metadata: {
        id: servicePage._id,
        createdAt: servicePage.createdAt,
        updatedAt: servicePage.updatedAt,

        // Slug Info
        slug: {
          slugUrl: servicePage.basicInfo?.slugUrl || slugUrl,
          hasServicePage: true
        },

        // Stats
        stats: {
          servicesCount: servicePage.services?.length || 0,
          blocksCount: servicePage.blocks?.length || 0,
          reviewsCount: servicePage.reviews?.length || 0,
          displayReviewsCount: servicePage.reviews?.filter(r => r.display === true)?.length || 0,
          otherVendorsCount: servicePage.otherVendors?.length || 0,
          linkPairsCount: servicePage.internalLinks?.linkPairs?.length || 0,
          faqsCount: servicePage.faqs?.length || 0,
          // Calculate average rating from displayable reviews only
          averageRating: servicePage.reviews?.length > 0
            ? servicePage.reviews
              .filter(r => r.display === true && r.rating)
              .reduce((sum, review) => sum + review.rating, 0) /
            servicePage.reviews.filter(r => r.display === true && r.rating).length
            : 0
        }
      }
    };

    // Return successful response
    res.status(200).json({
      success: true,
      message: `Service page data for slug "${slugUrl}" retrieved successfully`,
      data: responseData
    });

  } catch (error) {
    console.error('Error in getServicePageByBasicInfoSlug:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching service page by slug',
      error: error.message,
      data: null
    });
  }
};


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
      isFeatured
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

    // Filter by service category
    if (serviceCategory) {
      filter['basicInfo.serviceCategory'] = serviceCategory;
    }

    // Filter by featured status
    if (isFeatured !== undefined) {
      filter['basicInfo.isFeatured'] = isFeatured === 'true';
    }

    // Search across multiple fields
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
        { 'seo.serviceKeywords': { $regex: searchRegex } },
        { 'services.serviceName': { $regex: searchRegex } },
        { 'blocks.blockTitle': { $regex: searchRegex } },
        { 'faqs.question': { $regex: searchRegex } },
        { 'faqs.answer': { $regex: searchRegex } }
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
        message: 'Invalid pagination parameters'
      });
    }

    // Sorting
    const sort = {};
    const validSortFields = ['createdAt', 'updatedAt', 'basicInfo.pageTitle', 'basicInfo.status',
      'basicInfo.location', 'basicInfo.serviceCategory', 'basicInfo.isFeatured',
      'basicInfo.priceRange', 'reviews.rating'];

    if (validSortFields.includes(sortBy)) {
      let sortField = sortBy;
      if (sortBy.startsWith('basicInfo.')) {
        sortField = sortBy;
      }
      sort[sortField] = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort['updatedAt'] = -1;
    }

    // Get service pages with pagination
    const servicePages = await ServicePage.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageSize)
      .select('-content.mainContent -content.h3Headings -services.serviceDescription -blocks.blockContent -otherVendors -reviews -topSearches -faqs')
      .lean();

    // Format response
    const processedServicePages = servicePages.map(page => {
      // Calculate average rating
      const avgRating = page.reviews && page.reviews.length > 0
        ? page.reviews.reduce((sum, review) => sum + (review.rating || 0), 0) / page.reviews.length
        : 0;

      return {
        _id: page._id,
        basicInfo: {
          ...page.basicInfo,
          location: page.basicInfo?.location || '',
          bannerImage: page.basicInfo?.bannerImage || '',
          serviceCategory: page.basicInfo?.serviceCategory || '',
          priceRange: page.basicInfo?.priceRange || '',
          isFeatured: page.basicInfo?.isFeatured || false
        },
        content: {
          mainContent: page.content?.mainContent ? `${page.content.mainContent.substring(0, 150)}...` : '',
          featuresCount: page.content?.features?.length || 0,
          benefitsCount: page.content?.benefits?.length || 0
        },
        seo: page.seo || {},
        services: page.services ? page.services.map(service => ({
          serviceName: service.serviceName,
          imageUrl: service.imageUrl
        })) : [],
        blocks: page.blocks ? page.blocks.map(block => ({
          blockTitle: block.blockTitle,
          blockType: block.blockType,
          imageUrl: block.imageUrl
        })) : [],
        internalLinks: {
          linkPairsCount: page.internalLinks?.linkPairs?.length || 0
        },
        stats: {
          servicesCount: page.services?.length || 0,
          blocksCount: page.blocks?.length || 0,
          reviewsCount: page.reviews?.length || 0,
          faqsCount: page.faqs?.length || 0,
          avgRating: parseFloat(avgRating.toFixed(1))
        },
        createdAt: page.createdAt,
        updatedAt: page.updatedAt
      };
    });

    // Get total count for pagination
    const total = await ServicePage.countDocuments(filter);
    const totalPages = Math.ceil(total / pageSize);

    // Get unique service categories for filter options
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
          hasPreviousPage: pageNumber > 1
        },
        filters: {
          status: status || null,
          location: location || null,
          serviceCategory: serviceCategory || null,
          search: search || null,
          isFeatured: isFeatured || null
        },
        filterOptions: {
          categories: categories.filter(cat => cat),
          locations: locations.filter(loc => loc)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching service pages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service pages',
      error: error.message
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
        message: 'Service page not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service page fetched successfully',
      data: servicePage
    });
  } catch (error) {
    console.error('Error fetching service page:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service page',
      error: error.message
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
        message: 'Service page not found'
      });
    }

    // Only return published pages for public access
    if (servicePage.basicInfo.status !== 'Published') {
      return res.status(403).json({
        success: false,
        message: 'This page is not published'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service page fetched successfully',
      data: servicePage
    });
  } catch (error) {
    console.error('Error fetching service page by slug:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service page',
      error: error.message
    });
  }
};

/**
 * @desc    Get service page by location name (from basicInfo.location)
 * @route   GET /api/servicepages/location/:location
 * @access  Public
 */
export const getServicePageByLocation = async (req, res) => {
  try {
    const { location } = req.params;

    console.log(`Fetching service page for location: ${location}`);

    // Validate location parameter
    if (!location || location === 'undefined' || location === 'null') {
      return res.status(400).json({
        success: false,
        message: 'Location name is required',
        data: null
      });
    }

    // Find service page by location name (case-insensitive)
    const servicePage = await ServicePage.findOne({
      'basicInfo.location': { $regex: new RegExp(`^${location}$`, 'i') },
      'basicInfo.status': 'Published'
    }).lean();

    // If no service page found for this location
    if (!servicePage) {
      return res.status(404).json({
        success: false,
        message: `No published service page found for location "${location}"`,
        data: {
          location: location,
          hasServicePage: false
        }
      });
    }

    console.log(`Service page found for ${location}.`);

    // Format the response
    const responseData = {
      // Basic Info
      basicInfo: servicePage.basicInfo || {},

      // Content
      content: servicePage.content || {},

      // SEO
      seo: servicePage.seo || {},

      // Services
      services: servicePage.services || [],

      // Blocks
      blocks: servicePage.blocks || [],

      // Internal Links
      internalLinks: servicePage.internalLinks || {},

      // Other Vendors
      otherVendors: servicePage.otherVendors || [],

      // Reviews
      reviews: servicePage.reviews || [],

      // Top Searches
      topSearches: servicePage.topSearches || [],

      // FAQs
      faqs: normalizeFaqs(servicePage.faqs || []).filter(faq => faq.display),

      // Rating Schema
      ratingSchema: servicePage.ratingSchema || {},

      // Pricing Packages
      pricingPackages: servicePage.pricingPackages || {},

      // Metadata
      metadata: {
        id: servicePage._id,
        createdAt: servicePage.createdAt,
        updatedAt: servicePage.updatedAt,

        // Location Info
        location: {
          name: servicePage.basicInfo?.location || location,
          hasServicePage: true
        },

        // Stats
        stats: {
          servicesCount: servicePage.services?.length || 0,
          blocksCount: servicePage.blocks?.length || 0,
          reviewsCount: servicePage.reviews?.length || 0,
          otherVendorsCount: servicePage.otherVendors?.length || 0,
          linkPairsCount: servicePage.internalLinks?.linkPairs?.length || 0,
          faqsCount: servicePage.faqs?.length || 0
        }
      }
    };

    // Return successful response
    res.status(200).json({
      success: true,
      message: `Service page data for ${location} retrieved successfully`,
      data: responseData
    });

  } catch (error) {
    console.error('Error in getServicePageByLocation:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching location-specific service page',
      error: error.message,
      data: null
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

    console.log('=== UPDATE SERVICE PAGE REQUEST START ===');
    console.log('Update request for ID:', id);
    console.log('Request body keys:', Object.keys(req.body));

    // Check the structure of req.files
    console.log('Type of req.files:', typeof req.files);
    console.log('Is req.files an array?', Array.isArray(req.files));

    if (req.files) {
      console.log('All files received:');

      // Handle both array and object formats
      if (Array.isArray(req.files)) {
        console.log('Files are in array format:');
        req.files.forEach((file, index) => {
          console.log(`File ${index}:`, {
            fieldname: file.fieldname,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size
          });
        });

        // Convert array to object format for easier access
        const filesObj = {};
        req.files.forEach(file => {
          if (!filesObj[file.fieldname]) {
            filesObj[file.fieldname] = [];
          }
          filesObj[file.fieldname].push(file);
        });
        req.files = filesObj;
        console.log('Converted files to object format:', Object.keys(req.files));
      } else {
        // Already in object format
        console.log('Files are in object format:');
        Object.keys(req.files).forEach(key => {
          const fileArray = req.files[key];
          console.log(`- ${key}:`, Array.isArray(fileArray) ?
            fileArray.map(f => ({
              fieldname: f.fieldname,
              originalname: f.originalname,
              mimetype: f.mimetype,
              size: f.size
            })) :
            'Single file or not an array'
          );
        });
      }
    }

    let data;

    // Check if data is in req.body.data (when sent as FormData)
    if (req.body && req.body.data) {
      console.log('Parsing data from req.body.data');
      try {
        data = JSON.parse(req.body.data);
      } catch (parseError) {
        console.error('Error parsing JSON data:', parseError);
        return res.status(400).json({
          success: false,
          message: 'Invalid JSON data in form data'
        });
      }
    }
    // If it's a regular JSON request without FormData
    else if (req.body && (req.body.basicInfo || req.body.pageTitle)) {
      console.log('Using req.body directly as data');
      data = req.body;
    }
    else {
      console.log('No data found in request');
      return res.status(400).json({
        success: false,
        message: 'No data provided'
      });
    }

    console.log('Parsed data for update:', {
      hasBasicInfo: !!data.basicInfo,
      hasContent: !!data.content,
      hasSeo: !!data.seo,
      hasOtherVendors: !!data.otherVendors,
      dataKeys: Object.keys(data)
    });

    // Check if service page exists
    const existingServicePage = await ServicePage.findById(id);
    if (!existingServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found'
      });
    }

    // Destructure with defaults - matching ServicePage model
    const {
      basicInfo = {},
      content = {},
      seo = {},
      internalLinks = existingServicePage.internalLinks,
      otherVendors = existingServicePage.otherVendors,
      reviews = existingServicePage.reviews,
      topSearches = existingServicePage.topSearches,
      faqs = existingServicePage.faqs,
      ratingSchema = existingServicePage.ratingSchema,
      pricingPackages = existingServicePage.pricingPackages
    } = data;

    console.log("===============")
    console.log(pricingPackages)
    console.log("===============")


    console.log('Content data for update:', JSON.stringify(content, null, 2));
    console.log('OtherVendors data for update:', JSON.stringify(otherVendors, null, 2));

    // Handle banner image upload if provided
    let bannerImageUrl = existingServicePage.basicInfo.bannerImage;

    // Upload new banner image if provided in FormData
    if (req.files?.bannerImage) {
      // Get the first file (support both array and single file)
      const bannerFile = Array.isArray(req.files.bannerImage) ?
        req.files.bannerImage[0] : req.files.bannerImage;

      if (bannerFile) {
        try {
          console.log('Uploading new banner image to Cloudinary...');
          console.log('Banner image file:', {
            name: bannerFile.originalname,
            type: bannerFile.mimetype,
            size: bannerFile.size
          });

          const result = await uploadImageToCloudinary(
            bannerFile.buffer,
            "servicepage/banners"
          );
          bannerImageUrl = result.secure_url;
          console.log('New banner image uploaded successfully:', bannerImageUrl);
        } catch (uploadError) {
          console.error('Banner image upload error:', uploadError);
          return res.status(400).json({
            success: false,
            message: 'Failed to upload banner image'
          });
        }
      }
    }
    // If banner image URL is being updated in basicInfo
    else if (basicInfo?.bannerImage && basicInfo.bannerImage !== existingServicePage.basicInfo.bannerImage) {
      // Check if it's a Base64 image (data URL)
      if (basicInfo.bannerImage.startsWith('data:image/')) {
        try {
          console.log('Processing Base64 banner image...');
          const result = await uploadBase64Image(basicInfo.bannerImage, "servicepage/banners");
          bannerImageUrl = result;
          console.log('Base64 banner image processed:', bannerImageUrl);
        } catch (uploadError) {
          console.error('Base64 image upload error:', uploadError);
          bannerImageUrl = existingServicePage.basicInfo.bannerImage; // Keep existing
        }
      } else if (basicInfo.bannerImage) {
        // Regular URL
        bannerImageUrl = basicInfo.bannerImage;
      }
    }

    // Process content sections for update - UPDATED SECTION
    // NOTE: mainDescription and section.paragraph are HTML from the admin's
    // RichTextEditor — sanitized here before ever reaching the database.
    let processedContent = {
      mainHeading: '',
      mainTitle: '',
      mainDescription: '',
      subDescription: '',
      sections: []
    };

    // Process content if provided
    if (content) {
      console.log('\nProcessing content data for update...');

      // Process main content fields
      processedContent = {
        mainHeading: content?.mainHeading?.trim() || existingServicePage.content?.mainHeading || '',
        mainTitle: content?.mainTitle?.trim() || existingServicePage.content?.mainTitle || '',
        mainDescription: content?.mainDescription !== undefined
          ? cleanHtml(content.mainDescription)
          : existingServicePage.content?.mainDescription || '',
        subDescription: content?.subDescription?.trim() || existingServicePage.content?.subDescription || '',
        sections: []
      };

      // Process sections if provided
      if (Array.isArray(content?.sections)) {
        console.log(`Processing ${content.sections.length} content sections for update...`);

        for (let i = 0; i < content.sections.length; i++) {
          const section = content.sections[i];
          console.log(`Processing section ${i} for update:`, {
            heading: section.heading,
            paragraphLength: section.paragraph?.length || 0,
            pointsCount: section.points?.length || 0
          });

          const processedSection = {
            heading: section.heading?.trim() || '',
            paragraph: cleanHtml(section.paragraph),
            points: []
          };

          // Process points if provided
          if (Array.isArray(section.points)) {
            processedSection.points = section.points
              .map(point => point?.trim())
              .filter(point => point); // Remove empty points
          }

          // Only add section if it has content
          if (processedSection.heading || processedSection.paragraph || processedSection.points.length > 0) {
            processedContent.sections.push(processedSection);
          }
        }
      } else if (Array.isArray(existingServicePage.content?.sections)) {
        // Use existing sections if no new sections provided
        processedContent.sections = existingServicePage.content.sections;
        console.log('Using existing sections for update');
      } else {
        console.log('No content sections found for update');
      }
    }

    console.log('Processed content for update:', JSON.stringify(processedContent, null, 2));

    // Process otherVendors with portfolio image uploads for update
    let processedOtherVendors = otherVendors;
    if (Array.isArray(otherVendors)) {
      console.log(`\nProcessing ${otherVendors.length} other vendor sections for update...`);

      processedOtherVendors = [];

      for (let sectionIndex = 0; sectionIndex < otherVendors.length; sectionIndex++) {
        const section = otherVendors[sectionIndex];
        console.log(`\nProcessing section ${sectionIndex} for update:`, {
          title: section.title,
          vendorCount: section.vendors?.length || 0
        });

        const processedSection = {
          title: section.title?.trim() || '',
          selectedService: section.selectedService?.trim() || '',
          searchQuery: section.searchQuery?.trim() || '',
          isMain: section.isMain || false,
          vendors: []
        };

        // Process vendors in this section
        if (Array.isArray(section.vendors)) {
          console.log(`Processing ${section.vendors.length} vendors in section ${sectionIndex} for update`);

          for (let vendorIndex = 0; vendorIndex < section.vendors.length; vendorIndex++) {
            const vendor = section.vendors[vendorIndex];
            console.log(`\nProcessing vendor ${vendorIndex} in section ${sectionIndex} for update:`, {
              studioName: vendor.studioName,
              portfolioImagesCount: vendor.portfolioImages?.length || 0
            });

            // In updateServicePage function, find the vendor processing section
            const processedVendor = {
              studioName: vendor.studioName?.trim() || '',
              studioDescription: vendor.studioDescription?.trim() || '',
              eventLocation: vendor.eventLocation?.trim() || '',
              rating: vendor.rating?.trim() || '',
              pricing: vendor.pricing?.trim() || '',
              area: vendor.area?.trim() || '',
              vendorSlug: vendor.vendorSlug?.trim() || '',
              services: Array.isArray(vendor.services)
                ? vendor.services.map(s => s?.trim()).filter(s => s)
                : [],
              portfolioImages: [], // Will store uploaded URLs
              selected: vendor.selected || false,
              // ADD THESE TWO LINES
              isPremium: vendor.isPremium || false,
              registeredVendor: vendor.registeredVendor?.trim() || ''
            };

            // Process portfolio images for this vendor
            // First, check for existing image URLs (from edit mode)
            const existingImageUrls = Array.isArray(vendor.portfolioImages)
              ? vendor.portfolioImages.filter(img => typeof img === 'string' && img.startsWith('http'))
              : [];

            console.log(`- Vendor ${vendorIndex} has ${existingImageUrls.length} existing image URLs`);

            // Process new uploaded portfolio images
            const uploadedImageUrls = [];

            // Check for uploaded portfolio images for this vendor
            // The naming convention is: otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}
            let imageIndex = 0;
            let hasMoreImages = true;

            while (hasMoreImages) {
              const imageKey = `otherVendor${sectionIndex}_vendor${vendorIndex}_portfolio${imageIndex}`;

              if (req.files?.[imageKey]) {
                console.log(`- Found portfolio image ${imageIndex} for vendor ${vendorIndex} in section ${sectionIndex}`);

                // Get the first file (support both array and single file)
                const imageFile = Array.isArray(req.files[imageKey]) ?
                  req.files[imageKey][0] : req.files[imageKey];

                if (imageFile) {
                  try {
                    console.log(`- Uploading portfolio image ${imageIndex} to Cloudinary...`);
                    const result = await uploadImageToCloudinary(
                      imageFile.buffer,
                      "servicepage/portfolio"
                    );
                    uploadedImageUrls.push(result.secure_url);
                    console.log(`- Portfolio image ${imageIndex} uploaded successfully:`, result.secure_url);
                  } catch (uploadError) {
                    console.error(`- Portfolio image ${imageIndex} upload error:`, uploadError);
                    console.log(`- Continuing without portfolio image ${imageIndex}`);
                  }
                }

                imageIndex++;
              } else {
                // No more images found
                hasMoreImages = false;
                console.log(`- No more portfolio images found for vendor ${vendorIndex} after ${imageIndex} images`);
              }
            }

            // Combine existing URLs with newly uploaded URLs
            processedVendor.portfolioImages = [...existingImageUrls, ...uploadedImageUrls];
            console.log(`- Total portfolio images for vendor ${vendorIndex}: ${processedVendor.portfolioImages.length}`);

            // Add processed vendor to section
            processedSection.vendors.push(processedVendor);
          }
        }

        // Add processed section to result
        processedOtherVendors.push(processedSection);
      }
    } else {
      console.log('No otherVendors array found for update or otherVendors is not an array');
    }

    console.log('\nProcessed otherVendors for update:', JSON.stringify(processedOtherVendors, null, 2));

    // Check for duplicate slug if slug is being updated
    if (basicInfo?.slugUrl && basicInfo.slugUrl !== existingServicePage.basicInfo.slugUrl) {
      const duplicateSlug = await ServicePage.findOne({
        'basicInfo.slugUrl': basicInfo.slugUrl,
        _id: { $ne: id }
      });

      if (duplicateSlug) {
        return res.status(400).json({
          success: false,
          message: 'Slug URL already exists. Please use a unique slug.'
        });
      }
    }

    // Prepare update data
    const updateData = {};

    // Update basicInfo with merged data
    if (basicInfo) {
      updateData.basicInfo = {
        ...existingServicePage.basicInfo.toObject(),
        ...basicInfo,
        bannerImage: bannerImageUrl // Use the updated banner image URL
      };
    }

    // Update content with merged data - UPDATED SECTION
    // NOTE: mainDescription and section.paragraph are HTML from the admin's
    // RichTextEditor — sanitized here before ever reaching the database.
    if (content) {
      updateData.content = {
        mainHeading: content.mainHeading !== undefined ? content.mainHeading.trim() : existingServicePage.content.mainHeading,
        mainTitle: content.mainTitle !== undefined ? content.mainTitle.trim() : existingServicePage.content.mainTitle,
        mainDescription: content.mainDescription !== undefined ? cleanHtml(content.mainDescription) : existingServicePage.content.mainDescription,
        subDescription: content.subDescription !== undefined ? content.subDescription.trim() : existingServicePage.content.subDescription,
        sections: Array.isArray(content.sections)
          ? content.sections.map(section => ({
            heading: section.heading?.trim() || '',
            paragraph: cleanHtml(section.paragraph),
            points: Array.isArray(section.points)
              ? section.points.map(p => p?.trim()).filter(p => p)
              : []
          })).filter(section => section.heading || section.paragraph || section.points.length > 0)
          : existingServicePage.content.sections || []
      };
    }

    // Update SEO with merged data
    if (seo) {
      updateData.seo = {
        ...existingServicePage.seo.toObject(),
        ...seo
      };
    }

    // Update internal links if provided
    if (internalLinks !== undefined) {
      updateData.internalLinks = {
        linkPairs: Array.isArray(internalLinks.linkPairs)
          ? internalLinks.linkPairs.map(pair => ({
            blockName: pair.blockName?.trim() || '',
            linkUrl: pair.linkUrl?.trim() || ''
          })).filter(pair => pair.blockName && pair.linkUrl)
          : []
      };
    }

    // Update other vendors if provided - use the processedOtherVendors
    if (otherVendors !== undefined) {
      // In updateServicePage function, find the updateData.otherVendors mapping section
      updateData.otherVendors = Array.isArray(processedOtherVendors)
        ? processedOtherVendors.map(ov => ({
          title: ov.title?.trim() || '',
          selectedService: ov.selectedService?.trim() || '',
          searchQuery: ov.searchQuery?.trim() || '',
          isMain: ov.isMain || false,
          vendors: Array.isArray(ov.vendors)
            ? ov.vendors.map(v => ({
              studioName: v.studioName?.trim() || '',
              studioDescription: v.studioDescription?.trim() || '',
              eventLocation: v.eventLocation?.trim() || '',
              rating: v.rating?.trim() || '',
              pricing: v.pricing?.trim() || '',
              area: v.area?.trim() || '',
              vendorSlug: v.vendorSlug?.trim() || '',
              services: Array.isArray(v.services)
                ? v.services.map(s => s?.trim()).filter(s => s)
                : [],
              portfolioImages: Array.isArray(v.portfolioImages)
                ? v.portfolioImages.filter(img => img)
                : [],
              selected: v.selected || false,
              // ADD THESE TWO LINES
              isPremium: v.isPremium || false,
              registeredVendor: v.registeredVendor?.trim() || ''
            })).filter(v => v.studioName || v.studioDescription)
            : []
        })).filter(ov => ov.title)
        : [];
    }

    // Update reviews if provided
    if (reviews !== undefined) {
      updateData.reviews = Array.isArray(reviews)
        ? reviews.map(r => ({
          reviewerName: r.reviewerName?.trim() || '',
          reviewerContent: r.reviewerContent?.trim() || '',
          rating: typeof r.rating === 'number' ? Math.min(Math.max(r.rating, 1), 5) : 5,
          display: r.display !== undefined ? r.display : true,
          pageLocation: r.pageLocation || 'service'
        })).filter(r => r.reviewerName && r.reviewerContent)
        : [];
    }

    // Update top searches if provided
    if (topSearches !== undefined) {
      updateData.topSearches = Array.isArray(topSearches)
        ? topSearches.map(ts => ts?.trim()).filter(ts => ts)
        : [];
    }

    // Update FAQs if provided
    if (faqs !== undefined) {
      updateData.faqs = normalizeFaqs(faqs);
    }

    // Update rating schema if provided
    if (ratingSchema !== undefined) {
      updateData.ratingSchema = normalizeRatingSchema(ratingSchema, {
        itemName: updateData.basicInfo?.pageTitle || existingServicePage.basicInfo?.pageTitle || '',
        description:
          updateData.seo?.metaDescription ||
          existingServicePage.seo?.metaDescription ||
          updateData.basicInfo?.h1Description ||
          existingServicePage.basicInfo?.h1Description ||
          '',
      });
    }

    if (pricingPackages !== undefined) {
      updateData.pricingPackages = normalizePricingPackages(pricingPackages);
    }

    console.log('\nUpdate data to be applied:', JSON.stringify(updateData, null, 2));

    existingServicePage.set(updateData);
    if (updateData.pricingPackages !== undefined) {
      existingServicePage.markModified('pricingPackages');
    }
    if (updateData.otherVendors !== undefined) {
      existingServicePage.markModified('otherVendors');
    }
    if (updateData.reviews !== undefined) {
      existingServicePage.markModified('reviews');
    }
    if (updateData.faqs !== undefined) {
      existingServicePage.markModified('faqs');
    }

    const updatedServicePage = await existingServicePage.save();

    console.log('Service page updated successfully:', updatedServicePage._id);
    console.log('Updated otherVendors count:', updatedServicePage.otherVendors?.length || 0);
    console.log('=== UPDATE SERVICE PAGE REQUEST END ===');

    res.status(200).json({
      success: true,
      message: 'Service page updated successfully',
      data: updatedServicePage
    });
  } catch (error) {
    console.error('Error updating service page:', error);
    console.error('Error stack:', error.stack);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = {};
      for (const field in error.errors) {
        errors[field] = error.errors[field].message;
      }

      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors
      });
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists. Please use a unique value.`
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating service page',
      error: error.message
    });
  }
};

/**
 * @desc    Update service page status
 * @route   PATCH /api/servicepages/:id/status
 * @access  Private
 */
export const updateServicePageStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['Published', 'Draft', 'Inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status is required (Published, Draft, or Inactive)'
      });
    }

    const updatedServicePage = await ServicePage.findByIdAndUpdate(
      id,
      { 'basicInfo.status': status },
      { new: true }
    );

    if (!updatedServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found'
      });
    }

    res.status(200).json({
      success: true,
      message: `Service page status updated to ${status}`,
      data: updatedServicePage
    });
  } catch (error) {
    console.error('Error updating service page status:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating service page status',
      error: error.message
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

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service page ID'
      });
    }

    const deletedServicePage = await ServicePage.findByIdAndDelete(id);

    if (!deletedServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service page deleted successfully',
      data: deletedServicePage
    });
  } catch (error) {
    console.error('Error deleting service page:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting service page',
      error: error.message
    });
  }
};

/**
 * @desc    Bulk delete service pages
 * @route   DELETE /api/servicepages/bulk-delete
 * @access  Private
 */
export const bulkDeleteServicePages = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Array of IDs is required'
      });
    }

    const result = await ServicePage.deleteMany({ _id: { $in: ids } });

    res.status(200).json({
      success: true,
      message: `${result.deletedCount} service page(s) deleted successfully`,
      data: result
    });
  } catch (error) {
    console.error('Error bulk deleting service pages:', error);
    res.status(500).json({
      success: false,
      message: 'Error bulk deleting service pages',
      error: error.message
    });
  }
};

/**
 * @desc    Get service page statistics
 * @route   GET /api/servicepages/stats
 * @access  Private
 */
export const getServicePageStats = async (req, res) => {
  try {
    const stats = await ServicePage.aggregate([
      {
        $group: {
          _id: '$basicInfo.status',
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$count' },
          byStatus: {
            $push: {
              status: '$_id',
              count: '$count'
            }
          }
        }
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
                  v: '$$item.count'
                }
              }
            }
          }
        }
      }
    ]);

    const locationStats = await ServicePage.aggregate([
      {
        $group: {
          _id: '$basicInfo.location',
          count: { $sum: 1 }
        }
      },
      {
        $match: {
          _id: { $ne: '', $exists: true }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    const categoryStats = await ServicePage.aggregate([
      {
        $group: {
          _id: '$basicInfo.serviceCategory',
          count: { $sum: 1 }
        }
      },
      {
        $match: {
          _id: { $ne: '', $exists: true }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Calculate average ratings
    const ratingStats = await ServicePage.aggregate([
      {
        $project: {
          avgRating: {
            $cond: {
              if: { $gt: [{ $size: '$reviews' }, 0] },
              then: { $avg: '$reviews.rating' },
              else: 0
            }
          }
        }
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$avgRating' },
          totalPagesWithReviews: {
            $sum: {
              $cond: {
                if: { $gt: ['$avgRating', 0] },
                then: 1,
                else: 0
              }
            }
          }
        }
      }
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
        byCategory: categoryStats.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        locationStats: locationStats,
        categoryStats: categoryStats,
        ratingStats: ratingStats[0] || { averageRating: 0, totalPagesWithReviews: 0 },
        featuredCount: await ServicePage.countDocuments({ 'basicInfo.isFeatured': true })
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
};

/**
 * @desc    Duplicate service page
 * @route   POST /api/servicepages/:id/duplicate
 * @access  Private
 */
export const duplicateServicePage = async (req, res) => {
  try {
    const { id } = req.params;

    const originalPage = await ServicePage.findById(id);
    if (!originalPage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found'
      });
    }

    // Create a duplicate with modified slug
    const duplicateData = originalPage.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;

    // Modify slug to indicate it's a duplicate
    duplicateData.basicInfo.slugUrl = `${duplicateData.basicInfo.slugUrl}-copy-${Date.now()}`;
    duplicateData.basicInfo.pageTitle = `${duplicateData.basicInfo.pageTitle} (Copy)`;
    duplicateData.basicInfo.status = 'Draft';
    duplicateData.basicInfo.isFeatured = false; // Reset featured status for duplicates

    const duplicatePage = new ServicePage(duplicateData);
    await duplicatePage.save();

    res.status(201).json({
      success: true,
      message: 'Service page duplicated successfully',
      data: duplicatePage
    });
  } catch (error) {
    console.error('Error duplicating service page:', error);
    res.status(500).json({
      success: false,
      message: 'Error duplicating service page',
      error: error.message
    });
  }
};

/**
 * @desc    Add review to service page
 * @route   POST /api/servicepages/:id/reviews
 * @access  Private
 */
export const addServiceReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewerName, reviewerContent, rating, pageLocation, display, serviceUsed } = req.body;

    const updatedServicePage = await ServicePage.findByIdAndUpdate(
      id,
      {
        $push: {
          reviews: {
            reviewerName: reviewerName || '',
            reviewerContent: reviewerContent || '',
            rating: rating || 5,
            pageLocation: pageLocation || 'service',
            display: display !== undefined ? display : true,
            serviceUsed: serviceUsed || ''
          }
        }
      },
      { new: true }
    );

    if (!updatedServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found'
      });
    }

    const newReview = updatedServicePage.reviews[updatedServicePage.reviews.length - 1];

    res.status(200).json({
      success: true,
      message: 'Review added successfully',
      data: newReview
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review',
      error: error.message
    });
  }
};

/**
 * @desc    Update review in service page
 * @route   PUT /api/servicepages/:id/reviews/:reviewId
 * @access  Private
 */
export const updateServiceReview = async (req, res) => {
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
    if (updateData.serviceUsed !== undefined) {
      setObject['reviews.$.serviceUsed'] = updateData.serviceUsed;
    }

    const updatedServicePage = await ServicePage.findOneAndUpdate(
      { _id: id, 'reviews._id': reviewId },
      {
        $set: setObject
      },
      { new: true }
    );

    if (!updatedServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page or review not found'
      });
    }

    const updatedReview = updatedServicePage.reviews.id(reviewId);

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review',
      error: error.message
    });
  }
};

/**
 * @desc    Delete review from service page
 * @route   DELETE /api/servicepages/:id/reviews/:reviewId
 * @access  Private
 */
export const deleteServiceReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;

    const updatedServicePage = await ServicePage.findByIdAndUpdate(
      id,
      {
        $pull: {
          reviews: { _id: reviewId }
        }
      },
      { new: true }
    );

    if (!updatedServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
      data: updatedServicePage.reviews
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting review',
      error: error.message
    });
  }
};

/**
 * @desc    Toggle review display status
 * @route   PATCH /api/servicepages/:id/reviews/:reviewId/display
 * @access  Private
 */
export const toggleServiceReviewDisplay = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const { display } = req.body;

    const updatedServicePage = await ServicePage.findOneAndUpdate(
      { _id: id, 'reviews._id': reviewId },
      {
        $set: { 'reviews.$.display': display }
      },
      { new: true }
    );

    if (!updatedServicePage) {
      return res.status(404).json({
        success: false,
        message: 'Service page or review not found'
      });
    }

    const updatedReview = updatedServicePage.reviews.id(reviewId);

    res.status(200).json({
      success: true,
      message: `Review ${display ? 'displayed' : 'hidden'} successfully`,
      data: updatedReview
    });
  } catch (error) {
    console.error('Error toggling review display:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review display',
      error: error.message
    });
  }
};

// Helper function to upload Base64 image
const uploadBase64Image = async (base64String, folder = "servicepage") => {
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


export const getServiceVendorBySlug = async (req, res) => {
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
    console.log(`Searching for service vendor with slug: ${cleanSlug}`);

    // Find the service page that contains this vendor
    const servicePage = await ServicePage.findOne({
      'otherVendors.vendors.vendorSlug': cleanSlug,
      'basicInfo.status': 'Published'
    }).lean(); // Use .lean() for better performance since we won't modify

    if (!servicePage) {
      console.log(`No service vendor found with slug: ${cleanSlug}`);
      return res.status(404).json({
        success: false,
        message: 'Service vendor not found',
        slug: cleanSlug,
      });
    }

    // Find the specific vendor in the otherVendors array
    let foundVendor = null;
    let vendorSection = null;
    let vendorIndex = -1;
    let sectionIndex = -1;

    // Search through all otherVendors sections
    for (let i = 0; i < servicePage.otherVendors.length; i++) {
      const section = servicePage.otherVendors[i];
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
        message: 'Vendor not found in the service page data',
        slug: cleanSlug,
      });
    }

    // Get related vendors from the same section (excluding the current one)
    const relatedVendors = vendorSection?.vendors?.filter((v, idx) =>
      v && idx !== vendorIndex && v.vendorSlug
    ) || [];

    // Get all vendors from the service page for "other services" section
    const allVendorsFromServicePage = [];
    const otherSections = [];

    servicePage.otherVendors.forEach((section, idx) => {
      if (section?.vendors) {
        section.vendors.forEach((vendor, vendorIdx) => {
          if (vendor && vendor.vendorSlug !== cleanSlug) {
            allVendorsFromServicePage.push({
              ...vendor,
              sectionTitle: section.title,
              sectionIndex: idx
            });
          }
        });

        // Collect other sections info
        if (idx !== sectionIndex) {
          otherSections.push({
            title: section.title,
            selectedService: section.selectedService,
            vendorCount: section.vendors?.length || 0
          });
        }
      }
    });

    // Format the vendor data for response
    const vendorData = {
      vendor: {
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
        isMain: vendorSection?.isMain || false,
        sectionIndex,
      },

      relatedVendors: relatedVendors.slice(0, 3).map(v => ({
        studioName: v.studioName || '',
        eventLocation: v.eventLocation || '',
        rating: v.rating || '',
        pricing: v.pricing || '',
        vendorSlug: v.vendorSlug || '',
        services: v.services?.slice(0, 3) || [],
        // ADD THIS LINE to include at least one portfolio image
        portfolioImages: (v.portfolioImages && v.portfolioImages.length > 0)
          ? [v.portfolioImages[0]] // Return only the first image
          : [], // Return empty array if no images
      })),

      otherVendorsFromService: allVendorsFromServicePage.slice(0, 6).map(v => ({
        studioName: v.studioName || '',
        studioDescription: v.studioDescription || '',
        eventLocation: v.eventLocation || '',
        rating: v.rating || '',
        pricing: v.pricing || '',
        vendorSlug: v.vendorSlug || '',
        services: v.services?.slice(0, 2) || [],
        sectionTitle: v.sectionTitle || '',
        registeredVendor: v.registeredVendor || "",
      })),

      otherSections: otherSections.slice(0, 3),

      servicePageContext: {
        id: servicePage._id,
        pageTitle: servicePage.basicInfo?.pageTitle || '',
        slugUrl: servicePage.basicInfo?.slugUrl || '',
        location: servicePage.basicInfo?.location || '',
        h1Description: servicePage.basicInfo?.h1Description || '',
        bannerImage: servicePage.basicInfo?.bannerImage || '',
      },

      metadata: {
        foundIn: 'ServicePage',
        servicePageId: servicePage._id.toString(),
        searchDate: new Date().toISOString(),
        totalRelatedVendors: relatedVendors.length,
        totalOtherVendors: allVendorsFromServicePage.length,
        isMainSection: vendorSection?.isMain || false,
      }
    };

    console.log(`Service vendor found: ${foundVendor.studioName} (${cleanSlug}) from service page: ${servicePage.basicInfo?.pageTitle}`);

    return res.status(200).json({
      success: true,
      message: 'Service vendor details fetched successfully',
      data: vendorData,
    });

  } catch (error) {
    console.error('Error fetching service vendor by slug:', error);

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
      message: 'Internal server error while fetching service vendor details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

export const searchServicePages = async (req, res) => {
  try {
    const { query = "" } = req.query;

    if (!query.trim()) {
      return res.json({
        success: true,
        data: [],
      });
    }

    // Split into words
    const words = query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const regexes = words.map((word) => new RegExp(word, "i"));

    const pages = await ServicePage.find({
      status: "Published",
      $or: regexes.flatMap((regex) => [
        { "basicInfo.pageTitle": regex },
        { "basicInfo.slugUrl": regex },
        { "seo.focusedKeyword": regex },
        { "content.mainHeading": regex },
        { "content.mainTitle": regex },
        { "content.mainDescription": regex },
        { "content.sections.title": regex },
        { "content.sections.description": regex },
        { "faqs.question": regex },
        { "faqs.answer": regex },
        { "reviews.review": regex },
      ]),
    });

    // ---------- Ranking ----------
    const ranked = pages
      .map((page) => {
        let score = 0;

        const title =
          page.basicInfo?.pageTitle?.toLowerCase() || "";

        const slug =
          page.basicInfo?.slugUrl?.toLowerCase() || "";

        const keyword =
          page.seo?.focusedKeyword?.toLowerCase() || "";

        const heading =
          page.content?.mainHeading?.toLowerCase() || "";

        const description =
          page.content?.mainDescription?.toLowerCase() || "";

        words.forEach((word) => {
          if (title.includes(word)) score += 100;
          if (slug.includes(word)) score += 90;
          if (keyword.includes(word)) score += 80;
          if (heading.includes(word)) score += 70;
          if (description.includes(word)) score += 50;

          page.faqs?.forEach((faq) => {
            if (faq.question?.toLowerCase().includes(word))
              score += 25;

            if (faq.answer?.toLowerCase().includes(word))
              score += 15;
          });

          page.reviews?.forEach((review) => {
            if (review.review?.toLowerCase().includes(word))
              score += 10;
          });
        });

        return {
          score,
          page,
        };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.page);

    res.json({
      success: true,
      data: ranked,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
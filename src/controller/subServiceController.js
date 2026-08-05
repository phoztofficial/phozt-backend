import SubService from "../model/subServiceModel.js";

/**
 * Safely extracts and normalizes incoming payload fields
 * regardless of whether they arrive as JSON or FormData.
 */
const extractSubServiceFields = (body) => {
  const source = typeof body.data === "string" ? JSON.parse(body.data) : body;

  // Extract nested stats or fallback to flat keys
  const stats = source.stats || {
    events: source.events || source.eventCount || "",
    duration: source.duration || "",
    price: source.price || source.startingPrice || "",
  };

  // Extract includedServices array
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

  // Extract rating object or flat rating/reviews values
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

  // Extract button texts
  let buttons = source.buttons || {};
  if (typeof buttons === "string") {
    try {
      buttons = JSON.parse(buttons);
    } catch {
      buttons = {};
    }
  }

  const extracted = {
    navigationService: source.navigationServiceId || source.navigationService,
    title: source.title,
    description: source.description || "",
    category: source.category || "",
    stats,
    includedServices,
    rating: {
      value: ratingValue,
      reviews: ratingReviews,
    },
    buttons: {
      packageText: buttons.packageText || source.buttonTitle || "Explore Packages",
      quoteText: buttons.quoteText || source.buttonUrl || "Get Free Quote",
    },
    whatsapp: source.whatsapp || "",
    active: source.active ?? true,
  };

  // Only attach image if explicitly passed as a string string URL
  if (source.image) {
    extracted.image = source.image;
  }

  return extracted;
};

/**
 * Create Sub Service
 */
export const createSubService = async (req, res) => {
  try {
    const parsedData = extractSubServiceFields(req.body);

    const image =
      req.file?.path ||
      req.file?.secure_url ||
      parsedData.image ||
      "";

    const subService = await SubService.create({
      ...parsedData,
      image,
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

/**
 * Get All Sub Services
 */
export const getAllSubServices = async (req, res) => {
  try {
    const subServices = await SubService.find()
      .populate("navigationService")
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

/**
 * Get Sub Services By Parent Service
 */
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
 * Update Sub Service
 */
export const updateSubService = async (req, res) => {
  try {
    const { id } = req.params;
    const parsedData = extractSubServiceFields(req.body);

    // If a new file is uploaded, set the new image path/URL
    if (req.file) {
      parsedData.image = req.file.path || req.file.secure_url;
    }

    const updated = await SubService.findByIdAndUpdate(
      id,
      parsedData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Sub Service not found",
      });
    }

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

/**
 * Delete Sub Service
 */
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
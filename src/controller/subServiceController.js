import SubService from "../model/subServiceModel.js";

/**
 * Create Sub Service
 */
export const createSubService = async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      eventCount,
      duration,
      startingPrice,
      navigationService,
      buttonTitle,
      buttonUrl,
    } = req.body;

    let includedServices = req.body.includedServices || [];

    // Handle comma separated values
    if (typeof includedServices === "string") {
      includedServices = includedServices
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }

    const image =
      req.file?.path ||
      req.file?.secure_url ||
      req.body.image ||
      "";

    const subService = await SubService.create({
      title,
      category,
      description,
      eventCount,
      duration,
      startingPrice,
      includedServices,
      image,
      navigationService,
      buttonTitle,
      buttonUrl,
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
    console.error(error);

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
    console.error(error);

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

    const updateData = {
      ...req.body,
    };

    if (req.file) {
      updateData.image =
        req.file.path || req.file.secure_url;
    }

    if (updateData.includedServices) {
      if (typeof updateData.includedServices === "string") {
        updateData.includedServices = updateData.includedServices
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean);
      }
    }

    const updated = await SubService.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
      }
    );

    return res.json({
      success: true,
      message: "Sub Service updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error(error);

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

    await SubService.findByIdAndDelete(id);

    return res.json({
      success: true,
      message: "Sub Service deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
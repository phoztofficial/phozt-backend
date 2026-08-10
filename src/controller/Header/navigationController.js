import NavigationService from '../../model/navigationServiceModel.js';
import SubService from '../../model/subServiceModel.js';
import { uploadImageToCloudinary } from '../../config/cloudinaryUpload.js';

//create-navigation-service
export const createNavigationService = async (req, res) => {
  try {
    const newNav = await NavigationService.create(req.body);
    res
      .status(200)
      .json({ success: true, message: 'Navigation created', data: newNav });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//create-subserivce
export const createSubService = async (req, res) => {
  try {
    let imageUrl = '';

    if (req.file) {
      const upload = await uploadImageToCloudinary(
        req.file.buffer,
        'subServices',
      );
      imageUrl = upload.secure_url;
    }

    const subService = await SubService.create({
      ...req.body,
      image: imageUrl,
    });

    res.status(200).json({
      success: true,
      message: 'Sub-service added successfully',
      data: subService,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//get-all-navigation-services
export const getAllNavigationServices = async (req, res) => {
  try {
    const navs = await NavigationService.find();
    res.status(200).json({ success: true, data: navs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//get-all-sub-services
//get-all-sub-services
export const getAllSubServices = async (req, res) => {
  try {
    const subs = await SubService.find()
      .populate({
        path: 'navigationService',
        select: 'title active', // Add active field if needed
      })
      .sort({ createdAt: -1 }); // Optional: sort by creation date

    res.status(200).json({
      success: true,
      data: subs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PUBLIC SUB SERVICES
export const getPublicSubServices = async (req, res) => {
  try {
    const subs = await SubService.find({
      active: true,
    })
      .populate({
        path: "navigationService",
        select: "title slugUrl active",
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: subs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * PUBLIC — GET a single sub-service by its own basicInfo.slugUrl.
 * This is what PackageDetailPage (and [slugUrl]/page.js's
 * tryGetPackageData) actually needs — it did not exist before,
 * even though the frontend already had an apiGetSubServiceBySlug
 * helper pointed at this route. That mismatch (frontend calling a
 * route with no matching backend handler) was why gallery/pricing/
 * reviews/FAQs never showed up on package detail pages: the request
 * was 404ing silently and falling through to fallback content.
 *
 * Only returns sub-services that are both `active` and have
 * basicInfo.status === "Published" — draft stubs (e.g. from the
 * bulk-import script) won't be publicly visible until published.
 *
 * @route   GET /api/navigation/subservice-by-slug/:slugUrl
 * @access  Public
 */
export const getSubServiceBySlug = async (req, res) => {
  try {
    const { slugUrl } = req.params;

    if (!slugUrl || slugUrl === 'undefined' || slugUrl === 'null') {
      return res.status(400).json({
        success: false,
        message: 'Slug URL is required',
      });
    }

    const subService = await SubService.findOne({
      'basicInfo.slugUrl': slugUrl,
      active: true,
    }).populate({
      path: 'navigationService',
      select: 'title slugUrl active',
    });

    if (!subService) {
      return res.status(404).json({
        success: false,
        message: `No sub-service found for slug "${slugUrl}"`,
      });
    }

    if (subService.basicInfo?.status !== 'Published') {
      return res.status(404).json({
        success: false,
        message: `Sub-service "${slugUrl}" exists but is not published`,
      });
    }

    res.status(200).json({
      success: true,
      message: `Sub-service data for slug "${slugUrl}" retrieved successfully`,
      data: subService,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//get-full-naviagtion-details
export const getAllNavigationWithSubServices = async (req, res) => {
  try {
    const data = await NavigationService.find().lean();

    const populated = await Promise.all(
      data.map(async (nav) => {
        const subServices = await SubService.find({
          navigationService: nav._id,
        });
        return { ...nav, subServices };
      }),
    );

    res.status(200).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//update-navigation-service
export const updateNavigationService = async (req, res) => {
  try {
    const updated = await NavigationService.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true },
    );
    if (!updated)
      return res
        .status(404)
        .json({ success: false, message: 'Navigation not found' });

    res
      .status(200)
      .json({ success: true, message: 'Navigation updated', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//update-sub-service
export const updateSubService = async (req, res) => {
  try {
    let updateData = { ...req.body };

    if (req.file) {
      const upload = await uploadImageToCloudinary(
        req.file.buffer,
        'subServices',
      );
      updateData.image = upload.secure_url;
    }

    const updated = await SubService.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true },
    );
    if (!updated)
      return res
        .status(404)
        .json({ success: false, message: 'Sub-service not found' });

    res
      .status(200)
      .json({ success: true, message: 'Sub-service updated', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//delete-navigation-service
export const deleteNavigationService = async (req, res) => {
  try {
    const deleted = await NavigationService.findByIdAndDelete(req.params.id);
    if (!deleted)
      return res
        .status(404)
        .json({ success: false, message: 'Navigation not found' });

    // Optionally delete subservices linked to this navigation
    await SubService.deleteMany({ navigationService: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Navigation and its sub-services deleted',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//delete-sub-service
export const deleteSubService = async (req, res) => {
  try {
    const deleted = await SubService.findByIdAndDelete(req.params.id);
    if (!deleted)
      return res
        .status(404)
        .json({ success: false, message: 'Sub-service not found' });

    res.status(200).json({ success: true, message: 'Sub-service deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getServiceStats = async (req, res) => {
  try {
    const now = new Date();

    const firstDayCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstDayNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1,
    );

    const firstDayLastMonth = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1,
    );

    const lastDayLastMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
    );

    const totalServices = await NavigationService.countDocuments({
      active: true,
    });

    const currentMonthServices = await NavigationService.countDocuments({
      active: true,
      createdAt: {
        $gte: firstDayCurrentMonth,
        $lt: firstDayNextMonth,
      },
    });

    const lastMonthServices = await NavigationService.countDocuments({
      active: true,
      createdAt: {
        $gte: firstDayLastMonth,
        $lte: lastDayLastMonth,
      },
    });

    res.json({
      success: true,
      totalServices,
      currentMonthServices,
      lastMonthServices,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
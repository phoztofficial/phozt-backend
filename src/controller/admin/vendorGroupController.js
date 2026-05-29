import VendorGroup from '../../model/vendorGroupModel.js';
import Vendor from '../../model/vendorAuthModel.js';

//create-vendor-group
export const createVendorGroup = async (req, res) => {
  try {
    // console.log('=== CREATE VENDOR GROUP START ===');
    // console.log('Request Body:', JSON.stringify(req.body, null, 2));
    // console.log('Admin from token:', req.admin);

    if (!req.admin || !req.admin.admin) {
      console.log('Admin authentication failed - req.admin:', req.admin);
      return res.status(401).json({ message: 'Admin authentication required' });
    }

    const { groupName, mainService, memberIds, city } = req.body;

    if (
      !groupName ||
      !mainService ||
      !memberIds ||
      !memberIds.length ||
      !city
    ) {
      console.log('Validation failed - missing fields');
      return res.status(400).json({ message: 'All fields are required' });
    }

    console.log('Validation passed');

    // Check vendor validity
    console.log('Checking vendors with IDs:', memberIds);
    console.log('For service:', mainService);

    const validVendors = await Vendor.find({
      _id: { $in: memberIds },
      vendorType: mainService,
    });

    console.log('Found valid vendors:', validVendors);
    console.log('Expected vendors count:', memberIds.length);
    console.log('Actual valid vendors count:', validVendors.length);

    if (validVendors.length !== memberIds.length) {
      console.log('Vendor validation failed');
      return res
        .status(400)
        .json({ message: 'Some vendors do not match the selected service' });
    }

    console.log('Vendor validation passed');

    console.log('Creating vendor group...');
    const group = new VendorGroup({
      groupName,
      mainService,
      city,
      members: memberIds,
      createdBy: req.admin.email,
    });

    console.log('Group object before save:', group);

    await group.save();
    console.log('Group saved successfully');

    // Populate group
    const populatedGroup = await VendorGroup.findById(group._id).populate({
      path: 'members',
      select: 'businessName contactPersonName email mobile',
    });

    console.log('Group populated successfully');
    console.log('=== CREATE VENDOR GROUP SUCCESS ===');

    res.status(201).json({
      message: 'Vendor group created successfully',
      group: populatedGroup,
    });
  } catch (error) {
    console.log('=== CREATE VENDOR GROUP ERROR ===');
    console.error('Error Name:', error.name);
    console.error('Error Message:', error.message);
    console.error('Error Stack:', error.stack);

    // More specific error logging
    if (error.name === 'ValidationError') {
      console.error('Mongoose Validation Error Details:', error.errors);
    }
    if (error.name === 'CastError') {
      console.error('Cast Error Details:', error);
    }

    res.status(500).json({
      message: 'Server error while creating vendor group',
    });
  }
};

// get-vendors-by-service
export const getVendorsByService = async (req, res) => {
  try {
    const { service, city } = req.query;

    if (!service) {
      return res
        .status(400)
        .json({ message: 'Service query parameter is required' });
    }

    const query = {
      vendorType: service,
    };

    if (city) {
      query.city = city;
    }

    const vendors = await Vendor.find(query).select(
      '_id businessName email mobile city',
    );

    res.status(200).json(vendors);
  } catch (error) {
    console.error('Get vendors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get-all-vendor-groups
export const getAllVendorGroups = async (req, res) => {
  try {
    const { city } = req.query;

    const filter = {};
    if (city) {
      filter.city = city;
    }

    const groups = await VendorGroup.find(filter)
      .populate({
        path: 'members',
        select: 'businessName contactPersonName email mobile status',
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: 'Vendor groups fetched successfully',
      groups,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Remove-member-from-group
export const removeMemberFromGroup = async (req, res) => {
  try {
    const { groupId, vendorId } = req.params;
    const updatedGroup = await VendorGroup.findByIdAndUpdate(
      groupId,
      { $pull: { members: vendorId } },
      { new: true },
    ).populate({
      path: 'members',
      select: 'businessName contactPersonName email mobile',
    });

    if (!updatedGroup) {
      return res.status(404).json({ message: 'Vendor group not found' });
    }

    res.status(200).json({
      message: 'Vendor removed from group successfully',
      group: updatedGroup,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// add-member-to-group
export const addVendorToGroup = async (req, res) => {
  try {
    const { groupId, vendorId } = req.params;

    // Find group
    const group = await VendorGroup.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Find vendor
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    // Validate service type match
    if (vendor.vendorType.toLowerCase() !== group.mainService.toLowerCase()) {
      return res.status(400).json({
        message: `Vendor type mismatch. Only ${group.mainService} vendors can be added to this group.`,
      });
    }

    // Check if vendor already in group
    const alreadyMember = group.members.some(
      (id) => id.toString() === vendorId,
    );
    if (alreadyMember) {
      return res
        .status(400)
        .json({ message: 'Vendor already added to this group' });
    }

    // Add vendor ID to members list
    group.members.push(vendor._id);
    await group.save();

    // Populate vendor details before sending response
    const populatedGroup = await VendorGroup.findById(group._id).populate({
      path: 'members',
      select: 'businessName contactPersonName mobile email vendorType',
    });

    res.status(200).json({
      message: 'Vendor added to group successfully',
      group: populatedGroup,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error adding vendor to group',
      error: error.message,
    });
  }
};

// delete-vendor-group
export const deleteVendorGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    // Check if group exists
    const group = await VendorGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Vendor group not found' });
    }

    // Delete group
    await VendorGroup.findByIdAndDelete(groupId);

    res.status(200).json({ message: 'Vendor group deleted successfully' });
  } catch (error) {
    res.status(500).json({
      message: 'Error deleting vendor group',
      error: error.message,
    });
  }
};

export const getAllVendors = async (req, res) => {
  try {
    const vendors = await Vendor.find({}).select(
      '_id businessName email mobile city vendorType',
    );

    res.status(200).json({
      success: true,
      data: vendors,
    });
  } catch (error) {
    console.error('Get all vendors error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
};

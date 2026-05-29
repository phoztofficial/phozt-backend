import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import VendorGroup from '../../model/vendorGroupModel.js';
import Vendor from '../../model/vendorAuthModel.js';
import Lead from '../../model/publicLeadModel.js';
import { sendWhatsappMessage } from '../../utils/sendWhatsapp.js';
import Admin from '../../model/adminModel.js';
import { sendEmail } from '../../utils/sendEmail.js';
import { otpStore } from '../../utils/otpStore.js';
import AdminLead from '../../model/AdminLeadModel.js';
import PublicLead from '../../model/publicLeadModel.js';

import Portfolio from '../../model/portfolioModel.js';
import mongoose from 'mongoose';
dotenv.config();

export const adminLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        message: 'Identifier and password required',
      });
    }

    if (identifier !== process.env.ADMIN_EMAIL) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    const admin = await Admin.findOne();
    if (!admin) {
      return res.status(500).json({ message: 'Admin not configured' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    const token = jwt.sign(
      { admin: true, email: identifier },
      process.env.JWT_SECRET,
      { expiresIn: '30d' },
    );

    res.status(200).json({
      message: 'Admin login successful',
      token,
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const adminForgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) return res.status(400).json({ message: 'Email is required' });

  if (email !== process.env.ADMIN_EMAIL) {
    return res.status(403).json({ message: 'Unauthorized email' });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  otpStore.otp = otp;
  otpStore.expiresAt = Date.now() + 5 * 60 * 1000;

  await sendEmail(
    email,
    'Admin Password Reset OTP',
    `Your OTP is ${otp}. It is valid for 5 minutes.`,
  );

  res.status(200).json({
    message: 'OTP sent successfully',
  });
};

export const verifyAdminOtp = (req, res) => {
  const { otp } = req.body;

  if (!otp) return res.status(400).json({ message: 'OTP is required' });

  if (
    otpStore.otp !== otp ||
    !otpStore.expiresAt ||
    Date.now() > otpStore.expiresAt
  ) {
    return res.status(400).json({ message: 'Invalid or expired OTP' });
  }

  otpStore.verified = true;

  res.status(200).json({
    message: 'OTP verified successfully',
  });
};

export const adminResetPassword = async (req, res) => {
  const { newPassword, confirmPassword } = req.body;

  if (!otpStore.verified) {
    return res.status(403).json({
      message: 'OTP verification required',
    });
  }

  if (!newPassword || !confirmPassword) {
    return res.status(400).json({ message: 'All fields required' });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await Admin.updateOne({}, { password: hashedPassword }, { upsert: true });

  otpStore.otp = null;
  otpStore.expiresAt = null;
  otpStore.verified = false;

  res.status(200).json({
    message: 'Password reset successful',
  });
};

// export const assignSingleVendor = async (req, res) => {
//   try {
//     const { leadId, vendorId, leadType, previousLeadId, previousLeadType } =
//       req.body;

//     console.log('📥 assignSingleVendor called');
//     console.log('Lead ID:', leadId);
//     console.log('Vendor ID:', vendorId);
//     console.log('Lead Type:', leadType);
//     console.log('Previous Lead ID:', previousLeadId);
//     console.log('Previous Lead Type:', previousLeadType);

//     // Validation
//     if (!leadId || !vendorId) {
//       return res.status(400).json({
//         success: false,
//         message: 'Lead ID and Vendor ID are required',
//       });
//     }

//     if (!leadType || !['admin', 'public'].includes(leadType)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Valid Lead Type is required (admin or public)',
//       });
//     }

//     if (!mongoose.Types.ObjectId.isValid(leadId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid lead ID',
//       });
//     }

//     if (!mongoose.Types.ObjectId.isValid(vendorId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid vendor ID',
//       });
//     }

//     // =============================================
//     // STEP 1: If this is a REASSIGN, unassign the OLD lead first
//     // =============================================
//     if (previousLeadId && mongoose.Types.ObjectId.isValid(previousLeadId)) {
//       // Determine which model the old lead belongs to
//       // Fall back to checking both models if previousLeadType not sent
//       const prevLeadType = previousLeadType || leadType;
//       const PrevLeadModel = prevLeadType === 'admin' ? AdminLead : Lead;

//       const oldLead = await PrevLeadModel.findById(previousLeadId);

//       if (oldLead) {
//         oldLead.assignedSingleVendor = null;
//         oldLead.assignedVendorGroup = null;
//         oldLead.status = 'new'; // or 'unassigned' — whatever your app uses
//         await oldLead.save();
//         console.log('✅ Old lead unassigned:', previousLeadId);
//       } else {
//         // Try the other model in case leadType guess was wrong
//         const OtherModel = prevLeadType === 'admin' ? Lead : AdminLead;
//         const oldLeadOther = await OtherModel.findById(previousLeadId);
//         if (oldLeadOther) {
//           oldLeadOther.assignedSingleVendor = null;
//           oldLeadOther.assignedVendorGroup = null;
//           oldLeadOther.status = 'new';
//           await oldLeadOther.save();
//           console.log(
//             '✅ Old lead unassigned (other model found):',
//             previousLeadId,
//           );
//         } else {
//           console.warn(
//             '⚠️ Previous lead not found in either model:',
//             previousLeadId,
//           );
//         }
//       }
//     }

//     // =============================================
//     // STEP 2: Assign the NEW lead to this vendor
//     // =============================================
//     const LeadModel = leadType === 'admin' ? AdminLead : Lead;

//     const lead = await LeadModel.findById(leadId);
//     if (!lead) {
//       return res.status(404).json({
//         success: false,
//         message: `${leadType === 'admin' ? 'Admin' : 'Public'} lead not found`,
//       });
//     }

//     const vendor = await Vendor.findById(vendorId);
//     if (!vendor) {
//       return res.status(404).json({
//         success: false,
//         message: 'Vendor not found',
//       });
//     }

//     lead.assignedSingleVendor = new mongoose.Types.ObjectId(vendorId);
//     lead.assignedVendorGroup = null;
//     lead.status = 'assigned';
//     await lead.save();

//     console.log('✅ New lead assigned to vendor');

//     const populatedLead = await LeadModel.findById(leadId)
//       .populate('assignedSingleVendor', 'businessName email mobile city')
//       .populate('assignedVendorGroup', 'groupName');

//     return res.status(200).json({
//       success: true,
//       message: `${leadType === 'admin' ? 'Admin' : 'Public'} lead assigned to single vendor successfully`,
//       lead: populatedLead,
//       vendor: {
//         _id: vendor._id,
//         businessName: vendor.businessName,
//       },
//     });
//   } catch (error) {
//     console.error('❌ Error assigning single vendor:', error);
//     return res.status(500).json({
//       success: false,
//       message: 'Server error while assigning vendor',
//       error: error.message,
//     });
//   }
// };

export const assignSingleVendor = async (req, res) => {
  try {
    const { leadId, vendorId, leadType, previousLeadId, previousLeadType } =
      req.body;

    console.log(' assignSingleVendor called');
    console.log('Lead ID:', leadId);
    console.log('Vendor ID:', vendorId);
    console.log('Lead Type:', leadType);
    console.log('Previous Lead ID:', previousLeadId);
    console.log('Previous Lead Type:', previousLeadType);

    if (!leadId || !vendorId) {
      return res.status(400).json({
        success: false,
        message: 'Lead ID and Vendor ID are required',
      });
    }

    if (!leadType || !['admin', 'public'].includes(leadType)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Lead Type is required (admin or public)',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(leadId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vendor ID',
      });
    }

    if (previousLeadId && mongoose.Types.ObjectId.isValid(previousLeadId)) {
      const prevLeadType = previousLeadType || leadType;
      const PrevLeadModel = prevLeadType === 'admin' ? AdminLead : Lead;

      let oldLead = await PrevLeadModel.findById(previousLeadId);

      if (!oldLead) {
        const OtherModel = prevLeadType === 'admin' ? Lead : AdminLead;
        oldLead = await OtherModel.findById(previousLeadId);
      }

      if (oldLead) {
        oldLead.assignedSingleVendor = null;
        oldLead.assignedVendorGroup = null;
        oldLead.status = 'new';
        await oldLead.save();
        console.log(' Old lead unassigned:', previousLeadId);
      } else {
        console.warn(' Previous lead not found:', previousLeadId);
      }
    }

    const LeadModel = leadType === 'admin' ? AdminLead : Lead;

    const lead = await LeadModel.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: `${leadType === 'admin' ? 'Admin' : 'Public'} lead not found`,
      });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found',
      });
    }

    if (vendor.status === 'paused') {
      return res.status(400).json({
        success: false,
        message: 'Vendor package is paused. Cannot assign leads.',
      });
    }

    if (
      vendor.packageExpiryDate &&
      new Date(vendor.packageExpiryDate) < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vendor package has expired.',
      });
    }

    // ================================
    // STEP 4: ASSIGN LEAD
    // ================================
    lead.assignedSingleVendor = new mongoose.Types.ObjectId(vendorId);
    lead.assignedVendorGroup = null;
    lead.status = 'assigned';

    await lead.save();

    console.log(' New lead assigned to vendor');

    const populatedLead = await LeadModel.findById(leadId)
      .populate('assignedSingleVendor', 'businessName email mobile city')
      .populate('assignedVendorGroup', 'groupName');

    return res.status(200).json({
      success: true,
      message: `${
        leadType === 'admin' ? 'Admin' : 'Public'
      } lead assigned to single vendor successfully`,
      lead: populatedLead,
      vendor: {
        _id: vendor._id,
        businessName: vendor.businessName,
      },
    });
  } catch (error) {
    console.error(' Error assigning single vendor:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while assigning vendor',
      error: error.message,
    });
  }
};

export const assignLeadToGroup = async (req, res) => {
  try {
    const { leadId, groupId, leadType } = req.body;

    console.log(' assignLeadToGroup called');
    console.log('Lead ID:', leadId);
    console.log('Group ID:', groupId);
    console.log('Lead Type:', leadType);

    // Validation
    if (!leadId || !groupId) {
      return res.status(400).json({
        success: false,
        message: 'Lead ID and Group ID are required',
      });
    }

    if (!leadType || !['admin', 'public'].includes(leadType)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Lead Type is required (admin or public)',
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(leadId) ||
      !mongoose.Types.ObjectId.isValid(groupId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Lead ID or Group ID',
      });
    }

    const LeadModel = leadType === 'admin' ? AdminLead : Lead;

    // Find lead
    const lead = await LeadModel.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: `${leadType === 'admin' ? 'Admin' : 'Public'} lead not found`,
      });
    }

    // Find vendor group
    // const group = await VendorGroup.findById(groupId).populate('members');
    // if (!group) {
    //   return res.status(404).json({
    //     success: false,
    //     message: 'Vendor group not found',
    //   });
    // }
    // Find vendor group
    const group = await VendorGroup.findById(groupId).populate('members');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Vendor group not found',
      });
    }

    //  CHECK FOR PAUSED VENDORS
    const hasPausedVendor = group.members.some(
      (vendor) => vendor.status === 'paused',
    );

    if (hasPausedVendor) {
      return res.status(400).json({
        success: false,
        message: 'Vendor is paused. Cannot assign leads.',
      });
    }

    //  Assign vendor group to lead
    lead.assignedVendorGroup = new mongoose.Types.ObjectId(groupId);
    lead.assignedSingleVendor = null;
    lead.status = 'assigned';

    await lead.save();

    console.log(' Lead saved with group assignment');
    console.log('assignedVendorGroup type:', typeof lead.assignedVendorGroup);
    console.log('assignedVendorGroup value:', lead.assignedVendorGroup);

    //  Fetch the updated lead with populated data
    const populatedLead = await LeadModel.findById(leadId)
      .populate('assignedSingleVendor', 'businessName email mobile city')
      .populate('assignedVendorGroup', 'groupName');

    console.log(' Populated lead:', populatedLead);

    res.status(200).json({
      success: true,
      message: `${leadType === 'admin' ? 'Admin' : 'Public'} lead assigned to vendor group successfully`,
      data: {
        leadId: populatedLead._id,
        leadType,
        assignedVendorGroup: {
          _id: group._id,
          groupName: group.groupName,
          members: group.members.map((m) => ({
            _id: m._id,
            businessName: m.businessName,
            email: m.email,
            mobile: m.mobile,
            city: m.city,
            status: m.status,
          })),
        },
      },
      group: {
        _id: group._id,
        groupName: group.groupName,
      },
    });
  } catch (error) {
    console.error(' Error assigning lead to group:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning lead to group',
      error: error.message,
    });
  }
};

export const createAdminLead = async (req, res) => {
  try {
    const { name, contact, email, address, requirementDetails, eventBudget } =
      req.body;

    if (!name || !contact) {
      return res.status(400).json({
        success: false,
        message: 'Name and Contact are required',
      });
    }

    const lead = await AdminLead.create({
      name,
      contact,
      email,
      address,
      requirementDetails,
      eventBudget,
      createdBy: req.admin?._id || null,
    });

    return res.status(201).json({
      success: true,
      message: 'Admin lead created successfully',
      lead,
    });
  } catch (error) {
    console.error('Create Admin Lead Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create admin lead',
    });
  }
};

export const getAllAdminLeads = async (req, res) => {
  try {
    const leads = await AdminLead.find()
      .populate('assignedSingleVendor', 'businessName email mobile')
      .populate('assignedVendorGroup', 'groupName')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .exec();

    res.status(200).json({
      success: true,
      leads,
    });
  } catch (error) {
    console.error(' Error fetching admin leads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin leads',
    });
  }
};

export const deleteAdminLead = async (req, res) => {
  try {
    const { id } = req.params;
    const lead = await AdminLead.findByIdAndDelete(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Admin lead not found',
      });
    }

    res.status(200).json({
      success: true,
      message:
        'Admin lead deleted from Lead Management only. Customer Database not affected.',
    });
  } catch (error) {
    console.error(' Error deleting admin lead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete admin lead',
    });
  }
};

export const getVendorPortfolioById = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const vendor = await Vendor.findById(vendorId).select(
      'businessName city vendorType',
    );
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    const portfolio = await Portfolio.findOne({ vendor: vendorId });

    if (!portfolio) {
      return res.status(200).json({
        message: 'No portfolio found for this vendor',
        portfolio: null,
        vendor: {
          _id: vendor._id,
          businessName: vendor.businessName,
          city: vendor.city,
          vendorType: vendor.vendorType,
        },
      });
    }

    res.status(200).json({
      message: 'Portfolio fetched successfully',
      portfolio,
      vendor: {
        _id: vendor._id,
        businessName: vendor.businessName,
        city: vendor.city,
        vendorType: vendor.vendorType,
      },
    });
  } catch (error) {
    console.error('Error fetching vendor portfolio:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
};


export const updateVendorProfileByAdmin = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const updateData = req.body;

    const allowedFields = [
      'contactPersonName',
      'whatsappNumber',
      'address',
      'facebookLink',
      'instagramLink',
      'youtubeLink',
      'businessName',
      'city',
      'mobile',
      'status',
      'rating', // Added rating field
    ];

    const filteredData = {};
    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    // Optional: Add validation for rating value
    if (filteredData.rating !== undefined) {
      if (filteredData.rating < 0 || filteredData.rating > 5) {
        return res.status(400).json({ 
          message: 'Rating must be between 0 and 5' 
        });
      }
    }

    const updatedVendor = await Vendor.findByIdAndUpdate(
      vendorId,
      filteredData,
      { new: true, runValidators: true },
    ).select('-password -otp -otpExpiresAt -lastOtpSent');

    if (!updatedVendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.status(200).json({
      message: 'Vendor profile updated successfully',
      vendor: updatedVendor,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
// export const updateVendorProfileByAdmin = async (req, res) => {
//   try {
//     const { vendorId } = req.params;
//     const updateData = req.body;

//     const allowedFields = [
//       'contactPersonName',
//       'whatsappNumber',
//       'address',
//       'facebookLink',
//       'instagramLink',
//       'youtubeLink',
//       'businessName',
//       'city',
//       'mobile',
//       'status',
//     ];

//     const filteredData = {};
//     allowedFields.forEach((field) => {
//       if (updateData[field] !== undefined) {
//         filteredData[field] = updateData[field];
//       }
//     });

//     const updatedVendor = await Vendor.findByIdAndUpdate(
//       vendorId,
//       filteredData,
//       { new: true, runValidators: true },
//     ).select('-password -otp -otpExpiresAt -lastOtpSent');

//     if (!updatedVendor) {
//       return res.status(404).json({ message: 'Vendor not found' });
//     }

//     res.status(200).json({
//       message: 'Vendor profile updated successfully',
//       vendor: updatedVendor,
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: 'Server error' });
//   }
// };

export const getVendorLeadsByAdmin = async (req, res) => {
  try {
    const { vendorId } = req.params;

    // console.log(' vendorId received:', vendorId);

    const vendorGroups = await VendorGroup.find({
      members: vendorId,
    }).select('_id');

    // console.log(' vendorGroups:', vendorGroups);

    const groupIds = vendorGroups.map((g) => g._id);

    const publicLeads = await PublicLead.find({
      $or: [
        { assignedSingleVendor: vendorId },
        { assignedVendorGroup: { $in: groupIds } },
      ],
    });

    const adminLeads = await AdminLead.find({
      $or: [
        { assignedSingleVendor: vendorId },
        { assignedVendorGroup: { $in: groupIds } },
      ],
    });

    const allLeads = [...publicLeads, ...adminLeads];

    res.status(200).json({
      message: 'Vendor leads fetched (admin)',
      leads: allLeads,
    });
  } catch (err) {
    console.error(' ERROR IN getVendorLeadsByAdmin:', err);
    res.status(500).json({
      message: 'Error fetching vendor leads',
      error: err.message,
    });
  }
};

export const getReturnedLeadsByVendorForAdmin = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const publicReturned = await PublicLead.find({
      status: 'returned',
      returnedBy: vendorId,
    });

    const adminReturned = await AdminLead.find({
      status: 'returned',
      returnedBy: vendorId,
    });

    const leads = [...publicReturned, ...adminReturned];

    res.status(200).json({
      message: 'Returned leads fetched successfully',
      count: leads.length,
      leads,
    });
  } catch (error) {
    console.error('Error fetching returned leads for admin:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getVendorPortfolioByAdmin = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const portfolio = await Portfolio.findOne({ vendor: vendorId });

    if (!portfolio) {
      return res.status(404).json({ message: 'No portfolio found' });
    }

    res.status(200).json({ message: 'Portfolio fetched', portfolio });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

export const getVendorProfileByAdmin = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const vendor = await Vendor.findById(vendorId).select(
      '-password -otp -otpExpiresAt -lastOtpSent',
    );

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.status(200).json({ vendor });
  } catch (error) {
    console.error('Error fetching vendor profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const toggleVendorStatus = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.status = vendor.status === 'paused' ? 'active' : 'paused';

    await vendor.save();

    res.status(200).json({
      message: `Vendor is now ${vendor.status}`,
      vendor,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.vendorId);
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const group = await VendorGroup.findOne({ members: vendor._id });

    res.status(200).json({
      vendor: {
        ...vendor.toObject(),
        groupData: group ?? null,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getVendorStats = async (req, res) => {
  try {
    const now = new Date();

    // ---- DATE RANGES ----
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

    // ---- TOTAL ACTIVE VENDORS ----
    const totalVendors = await Vendor.countDocuments({
      status: 'active',
    });

    // ---- CURRENT MONTH VENDORS ----
    const currentMonthVendors = await Vendor.countDocuments({
      status: 'active',
      createdAt: {
        $gte: firstDayCurrentMonth,
        $lt: firstDayNextMonth,
      },
    });

    // ---- LAST MONTH VENDORS ----
    const lastMonthVendors = await Vendor.countDocuments({
      status: 'active',
      createdAt: {
        $gte: firstDayLastMonth,
        $lte: lastDayLastMonth,
      },
    });

    // ---- GROWTH CALCULATION ----
    let growthPercentage = 0;

    if (lastMonthVendors > 0) {
      growthPercentage =
        ((currentMonthVendors - lastMonthVendors) / lastMonthVendors) * 100;
    } else if (currentMonthVendors > 0) {
      growthPercentage = 100; // if last month was 0 but now we have vendors
    }

    res.json({
      success: true,
      totalVendors,
      currentMonthVendors,
      lastMonthVendors,
      growthPercentage: Number(growthPercentage.toFixed(1)),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getLeadStats = async (req, res) => {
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

    // ---- TOTAL LEADS ----
    const totalPublic = await PublicLead.countDocuments();
    const totalAdmin = await AdminLead.countDocuments();
    const totalLeads = totalPublic + totalAdmin;

    // ---- CURRENT MONTH ----
    const currentPublic = await PublicLead.countDocuments({
      createdAt: { $gte: firstDayCurrentMonth, $lt: firstDayNextMonth },
    });

    const currentAdmin = await AdminLead.countDocuments({
      createdAt: { $gte: firstDayCurrentMonth, $lt: firstDayNextMonth },
    });

    const currentMonthLeads = currentPublic + currentAdmin;

    // ---- LAST MONTH ----
    const lastPublic = await PublicLead.countDocuments({
      createdAt: { $gte: firstDayLastMonth, $lte: lastDayLastMonth },
    });

    const lastAdmin = await AdminLead.countDocuments({
      createdAt: { $gte: firstDayLastMonth, $lte: lastDayLastMonth },
    });

    const lastMonthLeads = lastPublic + lastAdmin;

    res.json({
      success: true,
      totalLeads,
      currentMonthLeads,
      lastMonthLeads,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

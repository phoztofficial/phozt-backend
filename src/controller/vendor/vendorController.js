import Vendor from '../../model/vendorAuthModel.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs'; // ADD THIS IMPORT
import { sendEmail } from '../../utils/sendEmail.js';
import VendorGroup from '../../model/vendorGroupModel.js';
import Lead from '../../model/leadsModel.js';
import PublicLead from '../../model/publicLeadModel.js';
import AdminLead from '../../model/AdminLeadModel.js';
import HomePage from '../../model/homePageModel.js';

dotenv.config();

// Vendor Login with Email and Password
export const vendorLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('Login attempt for email:', email); // Debug log

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    // Find vendor by email
    const vendor = await Vendor.findOne({ email }).select('+password');

    if (!vendor) {
      console.log('Vendor not found for email:', email); // Debug log
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    console.log('Vendor found:', vendor.email); // Debug log
    console.log('Stored password hash:', vendor.password); // Debug log

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, vendor.password);

    console.log('Password validation result:', isPasswordValid); // Debug log

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        vendorId: vendor._id,
        email: vendor.email,
        businessName: vendor.businessName,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    // Remove password from response
    const vendorWithoutPassword = await Vendor.findById(vendor._id).select(
      '-password -otp -otpExpiresAt -lastOtpSent',
    );

    console.log('Login successful for vendor:', vendor.email); // Debug log

    res.status(200).json({
      message: 'Login successful',
      token,
      vendor: vendorWithoutPassword,
    });
  } catch (error) {
    console.error('Login error details:', error);
    res.status(500).json({
      message: 'Server error during login',
    });
  }
};

// Other controller functions remain the same...
export const registerVendor = async (req, res) => {
  try {
    const { businessName, city, vendorType, mobile, email, password } =
      req.body;

    const existingVendor = await Vendor.findOne({
      $or: [{ email }, { mobile }],
    });
    if (existingVendor) {
      return res.status(400).json({ message: 'Vendor already exists.' });
    }

    const vendor = new Vendor({
      businessName,
      city,
      vendorType,
      mobile,
      email,
      password,
    });
    await vendor.save();

    res.status(201).json({ message: 'Vendor registered successfully', vendor });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const sendVendorOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const vendor = await Vendor.findOne({ email });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    //Limit OTP resend to 10 second
    const now = Date.now();
    if (vendor.lastOtpSent && now - vendor.lastOtpSent.getTime() < 10 * 1000) {
      return res.status(429).json({
        message: 'Please wait 10 seconds before requesting OTP again',
      });
    }
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    vendor.otp = otp;
    vendor.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    vendor.lastOtpSent = new Date();
    await vendor.save();
    await sendEmail(
      email,
      'Phozt Vendor Email Verification OTP',
      `Your OTP is ${otp}. Valid for 10 minutes.`,
    );
    res.status(200).json({ message: 'OTP sent successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const verifyVendorOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const vendor = await Vendor.findOne({ email });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    if (vendor.otp !== otp || vendor.otpExpiresAt < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Reset OTP fields
    vendor.otp = null;
    vendor.otpExpiresAt = null;
    vendor.lastOtpSent = null;
    await vendor.save();

    // Generate JWT token
    const token = jwt.sign(
      { vendorId: vendor._id, email: vendor.email },
      process.env.JWT_SECRET,
      { expiresIn: '3d' },
    );

    res.status(200).json({ message: 'OTP verified successfully', token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getVendorProfile = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.vendor._id).select(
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

export const updateVendorProfile = async (req, res) => {
  try {
    const vendorId = req.vendor._id;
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
    ];
    const filteredData = {};
    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined)
        filteredData[field] = updateData[field];
    });

    const updatedVendor = await Vendor.findByIdAndUpdate(
      vendorId,
      filteredData,
      { new: true, runValidators: true },
    ).select('-password -otp -otpExpiresAt -lastOtpSent');

    if (!updatedVendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res
      .status(200)
      .json({ message: 'Profile updated successfully', vendor: updatedVendor });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// export const getVendorLeads = async (req, res) => {
//   try {
//     const vendorId = req.vendor._id;

//     const groups = await VendorGroup.find({ members: vendorId }).populate(
//       'assignedLeads',
//     );

//     if (!groups.length) {
//       return res
//         .status(404)
//         .json({ message: 'Vendor is not part of any group' });
//     }

//     const allLeads = groups.flatMap((group) => group.assignedLeads);

//     if (!allLeads.length) {
//       return res
//         .status(404)
//         .json({ message: 'No assigned leads found', leads: [] });
//     }

//     res.status(200).json({
//       message: 'Assigned leads fetched successfully',
//       leads: allLeads,
//     });
//   } catch (error) {
//     console.error('Error fetching vendor leads:', error);
//     res
//       .status(500)
//       .json({ message: 'Error fetching assigned leads', error: error.message });
//   }
// };

export const getVendorLeads = async (req, res) => {
  try {
    const vendorId = req.vendor._id;

    // 1️⃣ Get vendor group IDs
    const vendorGroups = await VendorGroup.find({ members: vendorId }).select(
      '_id',
    );
    const groupIds = vendorGroups.map((g) => g._id);

    // 2️⃣ Fetch PUBLIC leads
    const publicLeads = await PublicLead.find({
      $or: [
        { assignedSingleVendor: vendorId },
        { assignedVendorGroup: { $in: groupIds } },
      ],
    })
      .populate('assignedSingleVendor', 'businessName')
      .populate('assignedVendorGroup', 'groupName');

    // 3️⃣ Fetch ADMIN leads
    const adminLeads = await AdminLead.find({
      $or: [
        { assignedSingleVendor: vendorId },
        { assignedVendorGroup: { $in: groupIds } },
      ],
    })
      .populate('assignedSingleVendor', 'businessName')
      .populate('assignedVendorGroup', 'groupName');

    // 4️⃣ Merge both
    const allLeads = [...publicLeads, ...adminLeads];

    return res.status(200).json({
      message: 'Assigned leads fetched successfully',
      count: allLeads.length,
      leads: allLeads,
    });
  } catch (error) {
    console.error('Vendor leads error:', error);
    res.status(500).json({ message: 'Error fetching vendor leads' });
  }
};

// Vendor returned leads
// export const ReturnLead = async (req, res) => {
//   try {
//     const vendorId = req.vendor._id;
//     const { leadId } = req.body;

//     if (!leadId) {
//       return res.status(400).json({ message: 'Lead ID is required' });
//     }

//     const updatedGroup = await VendorGroup.findOneAndUpdate(
//       {
//         members: vendorId,
//         assignedLeads: leadId,
//       },
//       {
//         $pull: { assignedLeads: leadId },
//         $addToSet: { returnedLeads: leadId },
//       },
//       { new: true },
//     );

//     if (!updatedGroup) {
//       return res.status(404).json({
//         message: 'Lead not assigned to this vendor',
//       });
//     }

//     res.status(200).json({
//       message: 'Lead returned successfully',
//     });
//   } catch (error) {
//     console.error('Error returning lead:', error);
//     res.status(500).json({ message: 'Server error' });
//   }
// };
export const ReturnLead = async (req, res) => {
  try {
    const vendorId = req.vendor._id;
    const { leadId } = req.body;

    if (!leadId) {
      return res.status(400).json({ message: 'Lead ID is required' });
    }

    // 1️⃣ Get vendor group IDs
    const vendorGroups = await VendorGroup.find({ members: vendorId }).select(
      '_id',
    );
    const groupIds = vendorGroups.map((g) => g._id);

    // 2️⃣ Find lead assigned to this vendor or vendor group
    const lead =
      (await PublicLead.findOne({
        _id: leadId,
        $or: [
          { assignedSingleVendor: vendorId },
          { assignedVendorGroup: { $in: groupIds } },
        ],
      })) ||
      (await AdminLead.findOne({
        _id: leadId,
        $or: [
          { assignedSingleVendor: vendorId },
          { assignedVendorGroup: { $in: groupIds } },
        ],
      }));

    if (!lead) {
      return res.status(404).json({
        message: 'Lead not assigned to this vendor',
      });
    }

    // 3️⃣ Return the lead
    lead.assignedSingleVendor = null;
    lead.assignedVendorGroup = null;
    lead.status = 'returned';
    lead.returnedBy = vendorId;
    lead.returnedAt = new Date();

    await lead.save();

    res.status(200).json({
      message: 'Lead returned successfully',
    });
  } catch (error) {
    console.error('Error returning lead:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Vendor undo return leads
// export const undoReturnLead = async (req, res) => {
//   try {
//     const vendorId = req.vendor._id;
//     const { leadId } = req.body;

//     if (!leadId) {
//       return res.status(400).json({ message: 'Lead ID is required' });
//     }

//     const updatedGroup = await VendorGroup.findOneAndUpdate(
//       {
//         members: vendorId,
//         returnedLeads: leadId,
//       },
//       {
//         $pull: { returnedLeads: leadId },
//         $addToSet: { assignedLeads: leadId },
//       },
//       { new: true },
//     );

//     if (!updatedGroup) {
//       return res.status(404).json({
//         message: 'Returned lead not found',
//       });
//     }

//     res.status(200).json({
//       message: 'Lead restored successfully',
//     });
//   } catch (error) {
//     console.error('Error restoring lead:', error);
//     res.status(500).json({ message: 'Server error' });
//   }
// };
export const undoReturnLead = async (req, res) => {
  try {
    const vendorId = req.vendor._id;
    const { leadId } = req.body;

    if (!leadId) {
      return res.status(400).json({ message: 'Lead ID is required' });
    }

    // 1️⃣ Get vendor group IDs
    const vendorGroups = await VendorGroup.find({ members: vendorId }).select(
      '_id',
    );
    const groupIds = vendorGroups.map((g) => g._id);

    // 2️⃣ Find returned lead that belongs to this vendor
    const lead =
      (await PublicLead.findOne({
        _id: leadId,
        status: 'returned',
        returnedBy: vendorId,
      })) ||
      (await AdminLead.findOne({
        _id: leadId,
        status: 'returned',
        returnedBy: vendorId,
      }));

    if (!lead) {
      return res.status(404).json({
        message: 'Returned lead not found or not returned by you',
      });
    }

    // 3️⃣ Restore assignment
    if (
      lead.assignedSingleVendor === null &&
      lead.assignedVendorGroup === null
    ) {
      // restore to vendor group if exists
      if (groupIds.length > 0) {
        lead.assignedVendorGroup = groupIds[0];
      } else {
        lead.assignedSingleVendor = vendorId;
      }
    }

    // 4️⃣ Restore status
    lead.status = 'assigned';
    lead.returnedBy = null;
    lead.returnedAt = null;

    await lead.save();

    res.status(200).json({
      message: 'Lead restored successfully',
    });
  } catch (error) {
    console.error('Error restoring lead:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getReturnedLeads = async (req, res) => {
  try {
    const vendorId = req.vendor._id;

    // 1️⃣ Get vendor groups
    const vendorGroups = await VendorGroup.find({ members: vendorId }).select(
      '_id',
    );
    const groupIds = vendorGroups.map((g) => g._id);

    // 2️⃣ Fetch returned leads (Public + Admin)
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
    console.error('Error fetching returned leads:', error);
    res.status(500).json({ message: 'Server error' });
  }
};



export const trackVendorView = async (req, res) => {
  try {
    const { id } = req.params;
    
    // First, try to find and update in Vendor collection (registered vendors)
    const registeredVendor = await Vendor.findByIdAndUpdate(
      id,
      { $inc: { viewCount: 1 } },
      { new: true }
    );

    if (registeredVendor) {
      // Found in Vendor collection
      return res.status(200).json({ 
        success: true, 
        viewCount: registeredVendor.viewCount 
      });
    }

    // If not found in Vendor collection, try HomePage collection
    const result = await HomePage.findOneAndUpdate(
      { 'otherVendors.vendors._id': id },
      { $inc: { 'otherVendors.$[].vendors.$[vendor].viewCount': 1 } },
      { 
        arrayFilters: [{ 'vendor._id': id }],
        new: true 
      }
    );

    if (!result) {
      return res.status(404).json({ 
        success: false, 
        message: 'Vendor not found' 
      });
    }

    // Find the updated vendor to return viewCount
    let viewCount = 0;
    for (const section of result.otherVendors) {
      const vendor = section.vendors.find(v => v._id.toString() === id);
      if (vendor) {
        viewCount = vendor.viewCount || 0;
        break;
      }
    }

    res.status(200).json({ 
      success: true, 
      viewCount 
    });
  } catch (error) {
    console.error('Error tracking view:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
};
// Get view count for a vendor
// Get view count for a vendor (works for both registered and homepage vendors)
export const getVendorViewCount = async (req, res) => {
  try {
    const { id } = req.params;
    
    // First, try to find in Vendor collection (registered vendors)
    const registeredVendor = await Vendor.findById(id).select('viewCount businessName');
    
    if (registeredVendor) {
      return res.status(200).json({ 
        success: true, 
        businessName: registeredVendor.businessName,
        viewCount: registeredVendor.viewCount || 0
      });
    }

    // If not found in Vendor collection, try HomePage collection
    const homePage = await HomePage.findOne(
      { 'otherVendors.vendors._id': id },
      { 'otherVendors.$': 1 }
    );

    if (!homePage) {
      return res.status(404).json({ 
        success: false, 
        message: 'Vendor not found' 
      });
    }

    // Find the specific vendor
    let foundVendor = null;
    for (const section of homePage.otherVendors) {
      const vendor = section.vendors.find(v => v._id.toString() === id);
      if (vendor) {
        foundVendor = vendor;
        break;
      }
    }

    if (!foundVendor) {
      return res.status(404).json({ 
        success: false, 
        message: 'Vendor not found' 
      });
    }

    res.status(200).json({ 
      success: true, 
      businessName: foundVendor.studioName,
      viewCount: foundVendor.viewCount || 0 
    });
  } catch (error) {
    console.error('Error fetching view count:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
};

// Reset view count (optional - for admin use)
export const resetVendorViewCount = async (req, res) => {
  try {
    const { id } = req.params;
    
    const vendor = await Vendor.findByIdAndUpdate(
      id,
      { viewCount: 0 },
      { new: true }
    );

    if (!vendor) {
      return res.status(404).json({ 
        success: false, 
        message: 'Vendor not found' 
      });
    }

    res.status(200).json({ 
      success: true, 
      message: 'View count reset successfully',
      viewCount: vendor.viewCount 
    });
  } catch (error) {
    console.error('Error resetting view count:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
};

// ======================================================
// PUBLIC VENDOR DETAILS
// GET /api/vendor/details/:vendorSlug
// ======================================================

export const getVendorDetails = async (req, res) => {
  try {
    const { vendorSlug } = req.params;

    // Search all homepage documents
    const homePages = await HomePage.find();

    let foundVendor = null;
    let sectionInfo = null;
    let homepageContext = null;

    for (const page of homePages) {
      if (!page.otherVendors) continue;

      for (const section of page.otherVendors) {
        const vendor = section.vendors?.find(
          (v) => v.vendorSlug === vendorSlug
        );

        if (vendor) {
          foundVendor = vendor;

          sectionInfo = {
            selectedService: section.selectedService || '',
            sectionTitle: section.sectionTitle || '',
          };

          homepageContext = {
            pageTitle: page.pageTitle || '',
            slugUrl: page.slugUrl || '',
            city: page.city || '',
          };

          break;
        }
      }

      if (foundVendor) break;
    }

    if (!foundVendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found',
      });
    }

    // Related vendors
    let relatedVendors = [];

    if (sectionInfo?.selectedService) {
      for (const page of homePages) {
        for (const section of page.otherVendors || []) {
          if (section.selectedService === sectionInfo.selectedService) {
            relatedVendors.push(
              ...(section.vendors || []).filter(
                (v) => v.vendorSlug !== vendorSlug
              )
            );
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        vendor: foundVendor,
        sectionInfo,
        homepageContext,
        relatedVendors: relatedVendors.slice(0, 6),
      },
    });
  } catch (error) {
    console.error('Error fetching vendor details:', error);

    return res.status(500).json({
      success: false,
      message: 'Server Error',
    });
  }
};
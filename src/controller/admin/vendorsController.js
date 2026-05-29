import Vendor from '../../model/vendorAuthModel.js';
// import VendorGroup from '../../model/vendorGroupModel.js';
// import Portfolio from '../../model/portfolioModel.js';

export const updateVendorStatus = async (req, res) => {
  try {
    const { vendorId } = req.params;
    let { status } = req.body;

    status = status.toLowerCase();

    if (!['active', 'paused'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const vendor = await Vendor.findByIdAndUpdate(
      vendorId,
      { status },
      { new: true },
    );

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.status(200).json({
      message:
        status === 'paused'
          ? 'Vendor paused successfully'
          : 'Vendor activated successfully',
      vendor,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

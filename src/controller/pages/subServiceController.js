export const updateSubService = async (req, res) => {
  try {
    const service = await SubService.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true // enforce schema rules (e.g. required navigationService) on update too
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Sub service not found"
      });
    }

    res.json({
      success: true,
      data: service
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
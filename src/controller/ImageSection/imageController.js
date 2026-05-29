// controllers/imageController.js
import Image from "../../models/ImageModel.js";
import sharp from 'sharp'; // For image processing

// Helper function to process image
const processImage = async (buffer, filename) => {
  try {
    // Get image metadata
    const metadata = await sharp(buffer).metadata();
    
    // Resize image if needed (max 1200px width)
    let processedBuffer = buffer;
    if (metadata.width > 1200) {
      processedBuffer = await sharp(buffer)
        .resize({ width: 1200, withoutEnlargement: true })
        .toBuffer();
    }
    
    // Convert to base64
    const base64 = processedBuffer.toString('base64');
    
    return {
      buffer: processedBuffer,
      base64,
      dimensions: {
        width: metadata.width,
        height: metadata.height
      },
      format: metadata.format,
      size: processedBuffer.length
    };
  } catch (error) {
    throw new Error('Image processing failed: ' + error.message);
  }
};

// Upload single image
export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    const { folder = 'general', title = '', altText = '', tags = '' } = req.body;

    // Process the image
    const processed = await processImage(req.file.buffer, req.file.originalname);
    
    // Parse tags if provided
    const tagArray = tags ? tags.split(',').map(tag => tag.trim()) : [];

    // Save to database
    const image = new Image({
      filename: req.file.originalname,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: processed.size,
      data: processed.buffer,
      base64: processed.base64,
      folder: folder,
      title: title,
      altText: altText,
      tags: tagArray,
      dimensions: processed.dimensions,
      uploadedBy: req.user?._id,
    });

    await image.save();

    // Don't send the buffer in response
    const imageResponse = image.toObject();
    delete imageResponse.data;

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      data: {
        ...imageResponse,
        url: image.url // Include the virtual URL
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Upload multiple images
export const bulkUploadImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No image files provided' });
    }

    const { folder = 'general' } = req.body;
    const uploadedImages = [];

    for (const file of req.files) {
      const processed = await processImage(file.buffer, file.originalname);
      
      const image = new Image({
        filename: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: processed.size,
        data: processed.buffer,
        base64: processed.base64,
        folder: folder,
        uploadedBy: req.user?._id,
        dimensions: processed.dimensions,
      });

      await image.save();
      
      // Prepare response without buffer
      const imageResponse = image.toObject();
      delete imageResponse.data;
      
      uploadedImages.push({
        ...imageResponse,
        url: image.url
      });
    }

    res.status(201).json({
      success: true,
      message: `${uploadedImages.length} images uploaded successfully`,
      data: uploadedImages,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all images with pagination and filtering
export const getAllImages = async (req, res) => {
  try {
    const { folder, page = 1, limit = 20, sort = '-createdAt', search = '' } = req.query;
    
    const query = {};
    
    // Filter by folder
    if (folder) query.folder = folder;
    
    // Search by filename or tags
    if (search) {
      query.$or = [
        { filename: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const images = await Image.find(query)
      .select('-data') // Exclude the binary data
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean(); // Use lean for better performance

    // Add URL to each image
    const imagesWithUrl = images.map(img => ({
      ...img,
      url: `data:${img.mimeType};base64,${img.base64}`
    }));

    const totalImages = await Image.countDocuments(query);
    const totalPages = Math.ceil(totalImages / parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        images: imagesWithUrl,
        totalImages,
        totalPages,
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single image by ID
export const getImageById = async (req, res) => {
  try {
    const image = await Image.findById(req.params.id).select('-data');
    
    if (!image) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    const imageResponse = image.toObject();
    imageResponse.url = `data:${image.mimeType};base64,${image.base64}`;

    res.status(200).json({ 
      success: true, 
      data: imageResponse 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get image file (for direct embedding)
export const getImageFile = async (req, res) => {
  try {
    const image = await Image.findById(req.params.id);
    
    if (!image) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // Set appropriate headers
    res.set({
      'Content-Type': image.mimeType,
      'Content-Length': image.size,
      'Content-Disposition': `inline; filename="${image.filename}"`
    });

    // Send the buffer
    res.send(image.data);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update image details
export const updateImage = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, altText, folder, tags, isActive } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (altText !== undefined) updateData.altText = altText;
    if (folder !== undefined) updateData.folder = folder;
    if (tags !== undefined) {
      updateData.tags = tags.split(',').map(tag => tag.trim());
    }
    if (isActive !== undefined) {
      updateData.isActive = isActive;
      // If setting as active, deactivate others in same folder
      if (isActive === true) {
        await Image.updateMany(
          { folder: folder || (await Image.findById(id)).folder, _id: { $ne: id } },
          { $set: { isActive: false } }
        );
      }
    }

    // Handle new image upload
    if (req.file) {
      const processed = await processImage(req.file.buffer, req.file.originalname);
      
      updateData.filename = req.file.originalname;
      updateData.originalName = req.file.originalname;
      updateData.mimeType = req.file.mimetype;
      updateData.size = processed.size;
      updateData.data = processed.buffer;
      updateData.base64 = processed.base64;
      updateData.dimensions = processed.dimensions;
    }

    const image = await Image.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).select('-data');

    if (!image) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    const imageResponse = image.toObject();
    imageResponse.url = `data:${image.mimeType};base64,${image.base64}`;

    res.status(200).json({
      success: true,
      message: 'Image updated successfully',
      data: imageResponse,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete image
export const deleteImage = async (req, res) => {
  try {
    const image = await Image.findById(req.params.id);
    
    if (!image) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // Delete from database
    await Image.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Image deleted successfully',
      data: { id: req.params.id, filename: image.filename },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get images by folder (specific for Call to Action)
export const getImagesByFolder = async (req, res) => {
  try {
    const { folder } = req.params;
    
    const images = await Image.find({ folder })
      .select('-data')
      .sort({ createdAt: -1 })
      .lean();

    const imagesWithUrl = images.map(img => ({
      ...img,
      url: `data:${img.mimeType};base64,${img.base64}`
    }));

    res.status(200).json({
      success: true,
      data: imagesWithUrl,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Set as active image (for Call to Action)
export const setActiveImage = async (req, res) => {
  try {
    const { id } = req.params;
    
    const image = await Image.findById(id);
    if (!image) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // Update all images in the same folder to inactive
    await Image.updateMany(
      { folder: image.folder },
      { $set: { isActive: false } }
    );

    // Set the selected image as active
    image.isActive = true;
    await image.save();

    const imageResponse = image.toObject();
    delete imageResponse.data;
    imageResponse.url = `data:${image.mimeType};base64,${image.base64}`;

    res.status(200).json({
      success: true,
      message: 'Image set as active successfully',
      data: imageResponse,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get active image by folder
export const getActiveImageByFolder = async (req, res) => {
  try {
    const { folder } = req.params;
    
    const activeImage = await Image.findOne({ 
      folder, 
      isActive: true 
    }).select('-data');

    if (!activeImage) {
      return res.status(200).json({
        success: true,
        data: null,
        message: 'No active image found for this folder'
      });
    }

    const imageResponse = activeImage.toObject();
    imageResponse.url = `data:${activeImage.mimeType};base64,${activeImage.base64}`;

    res.status(200).json({
      success: true,
      data: imageResponse,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get image statistics
export const getImageStats = async (req, res) => {
  try {
    const stats = await Image.aggregate([
      {
        $group: {
          _id: '$folder',
          count: { $sum: 1 },
          totalSize: { $sum: '$size' }
        }
      },
      {
        $project: {
          folder: '$_id',
          count: 1,
          totalSize: 1,
          _id: 0
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalStats = await Image.aggregate([
      {
        $group: {
          _id: null,
          totalImages: { $sum: 1 },
          totalStorage: { $sum: '$size' },
          avgSize: { $avg: '$size' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        byFolder: stats,
        totals: totalStats[0] || { totalImages: 0, totalStorage: 0, avgSize: 0 }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};  
import City from "../../model/cityModel.js";
import { uploadImageToCloudinary } from "../../config/cloudinaryUpload.js";
import geoip from "geoip-lite";
// **City CRUD Operations**

// Create a new city
// In your createCity function
export const createCity = async (req, res) => {
  try {
    console.log("1. Create city function started");
    console.log("2. Request body:", req.body);

    const {
      cityName,
      pinCode,
      isActive = true,
      proCount = 0,
    } = req.body;

    // Areas come as JSON string from multipart/form-data
    const areas = req.body.areas ? JSON.parse(req.body.areas) : [];

    console.log("3. Checking if city exists:", cityName);

const existingCity = await City.findOne({
  cityName: {
    $regex: `^${cityName}$`,
    $options: "i"
  }
});
    if (existingCity) {
      return res.status(400).json({
        success: false,
        message: "City already exists",
      });
    }

let cityImage = "";

if (req.file) {
  try {
    const result = await uploadImageToCloudinary(
      req.file.buffer,
      "cities"
    );
    cityImage = result.secure_url;
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: "Failed to upload city image",
    });
  }
}

    const cityData = {
      cityName,
      pinCode,
      isActive,
      areas,
      totalLocalAreas: areas.length,
      cityImage,
      proCount: Number(proCount) || 0,
    };

    const city = new City(cityData);

    await city.save();

    res.status(201).json({
      success: true,
      message: "City created successfully",
      data: city,
    });
  } catch (error) {
    console.error(error);

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all cities
// [SERVER] controller — getAllCities, corrected
export const getAllCities = async (req, res) => {
  try {
    const cities = await City.find().sort({ cityName: 1 });

    const totalCities = cities.length;

    const totalAreas = cities.reduce(
      (sum, city) => sum + (city.areas?.length || 0),
      0
    );

    const activeCities = cities.filter(
      (city) => city.isActive
    ).length;

    res.status(200).json({
      success: true,
      totalCities,
      totalAreas,
      activeCities,
      data: cities,
    });
  } catch (error) {
    console.error("Get all cities error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get single city by ID
export const getCityById = async (req, res) => {
  try {
    const city = await City.findById(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }
    
    res.status(200).json({
      success: true,
      data: city
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update city
export const updateCity = async (req, res) => {
  try {
    const { id } = req.params;

    const updateData = { ...req.body };
    // Check duplicate city name during update
if (updateData.cityName) {

  const existingCity = await City.findOne({
    cityName: {
      $regex: `^${updateData.cityName}$`,
      $options: "i"
    },
    _id: {
      $ne: id
    }
  });


  if (existingCity) {
    return res.status(400).json({
      success: false,
      message: "City name already exists"
    });
  }
}

    // Parse areas if sent as multipart/form-data
   if (updateData.areas && typeof updateData.areas === "string") {
    updateData.areas = JSON.parse(updateData.areas);
}

    // Update total area count
   if (updateData.areas) {
    updateData.totalLocalAreas = updateData.areas.length;
}

    // Convert proCount to number
    if (updateData.proCount !== undefined) {
      updateData.proCount = Number(updateData.proCount) || 0;
    }

    // If a new image is uploaded, replace the old one
   // If a new image is uploaded, replace the old one
    if (req.file) {
      try {
        const result = await uploadImageToCloudinary(
          req.file.buffer,
          "cities"
        );
        updateData.cityImage = result.secure_url;
      } catch (err) {
        return res.status(400).json({
          success: false,
          message: "Failed to upload city image",
        });
      }
    }

if(updateData.cityName){

 const duplicateCity = await City.findOne({
   cityName:{
     $regex:`^${updateData.cityName}$`,
     $options:"i"
   },
   _id:{
     $ne:id
   }
 });


 if(duplicateCity){
   return res.status(400).json({
     success:false,
     message:"City name already exists"
   });
 }

}


    const city = await City.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "City updated successfully",
      data: city,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete city
export const deleteCity = async (req, res) => {
  try {
    const city = await City.findByIdAndDelete(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "City deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// **Area Operations within City**

// Add area to city
export const addAreaToCity = async (req, res) => {
  try {
    const { cityId } = req.params;
    const { areaName, pinCode, status = "active" } = req.body;
    
    const city = await City.findById(cityId);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }
    
    // Check if area already exists in this city
    const existingArea = city.areas.find(
      area => area.areaName.toLowerCase() === areaName.toLowerCase()
    );
    
    if (existingArea) {
      return res.status(400).json({
        success: false,
        message: "Area already exists in this city"
      });
    }
    
    // Add new area
    city.areas.push({
      areaName,
      pinCode,
      status
    });
    
    await city.save();
    
    res.status(201).json({
      success: true,
      message: "Area added successfully",
      data: city
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Update area in city
export const updateAreaInCity = async (req, res) => {
  try {
    const { cityId, areaId } = req.params;
    const updateData = req.body;
    
    const city = await City.findById(cityId);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }
    
    // Find the area
    const areaIndex = city.areas.findIndex(area => area._id.toString() === areaId);
    
    if (areaIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Area not found"
      });
    }
    
    // Update area
    city.areas[areaIndex] = {
      ...city.areas[areaIndex].toObject(),
      ...updateData,
      _id: city.areas[areaIndex]._id // Preserve the ID
    };
    
    await city.save();
    
    res.status(200).json({
      success: true,
      message: "Area updated successfully",
      data: city
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Delete area from city
export const deleteAreaFromCity = async (req, res) => {
  try {
    const { cityId, areaId } = req.params;
    
    const city = await City.findById(cityId);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }
    
    // Find the area
    const areaIndex = city.areas.findIndex(area => area._id.toString() === areaId);
    
    if (areaIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Area not found"
      });
    }
    
    // Remove area
    city.areas.splice(areaIndex, 1);
    
    await city.save();
    
    res.status(200).json({
      success: true,
      message: "Area deleted successfully",
      data: city
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Get all areas from a city
// Get all areas from a city
export const getAreasByCity = async (req, res) => {
  try {
    const { cityId } = req.params;

    const city = await City.findById(cityId);

    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    const totalAreas = city.areas ? city.areas.length : 0;

    res.status(200).json({
      success: true,
      totalAreas,
      data: city.areas || [],
    });

  } catch (error) {
    console.error("Get areas error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// **Statistics & Dashboard**

// Get total cities and areas count
export const getStatistics = async (req, res) => {
  try {

    console.log("City statistics API called");


    const cities = await City.find();


    const totalCities = cities.length;


    const totalAreas = cities.reduce(
      (sum, city) => sum + (city.areas?.length || 0),
      0
    );


    const activeCities = cities.filter(
      city => city.isActive
    ).length;


    let activeAreas = 0;
    let inactiveAreas = 0;


    cities.forEach(city => {

      const areas = city.areas || [];


      areas.forEach(area => {

        if(area.status === "active"){
          activeAreas++;
        }
        else{
          inactiveAreas++;
        }

      });

    });


    res.status(200).json({

      success:true,

      data:{
        totalCities,
        totalAreas,
        activeCities,
        inactiveCities: totalCities - activeCities,
        activeAreas,
        inactiveAreas
      }

    });


  } catch(error){

    console.error(
      "Statistics error:",
      error
    );


    res.status(500).json({

      success:false,

      message:error.message

    });

  }
};

// Get all cities with pagination
export const getCitiesWithPagination = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const cities = await City.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const totalCities = await City.countDocuments();
    
    res.status(200).json({
      success: true,
      currentPage: page,
      totalPages: Math.ceil(totalCities / limit),
      totalCities,
      data: cities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Toggle city status (active/inactive)
export const toggleCityStatus = async (req, res) => {
  try {
    const { id } = req.params;
    
    const city = await City.findById(id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }
    
    city.isActive = !city.isActive;
    await city.save();
    
    res.status(200).json({
      success: true,
      message: `City ${city.isActive ? 'activated' : 'deactivated'} successfully`,
      data: city
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Get cities by pin code
export const getCitiesByPinCode = async (req, res) => {
  try {
    const { pincode } = req.params;
    
    const cities = await City.find({ pinCode: pincode }).sort({ cityName: 1 });
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get cities by status (active/inactive)
export const getCitiesByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    
    if (!['active', 'inactive'].includes(status.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'active' or 'inactive'"
      });
    }
    
    const isActive = status.toLowerCase() === 'active';
    const cities = await City.find({ isActive }).sort({ cityName: 1 });
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get active cities only (for dropdowns, forms, etc.)
export const getActiveCities = async (req, res) => {
  try {
    const cities = await City.find({ isActive: true })
      .select("cityName cityImage pinCode totalLocalAreas proCount")
      .sort({ cityName: 1 });

    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities,
    });
  } catch (error) {
    console.error("Get active cities error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Search cities by name (partial match)
export const searchCities = async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || query.trim() === '') {
      return res.status(400).json({
        success: false,
        message: "Search query is required"
      });
    }
    
    const cities = await City.find({
      cityName: { $regex: query, $options: 'i' }
    }).sort({ cityName: 1 }).limit(20);
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Bulk update cities status
export const bulkUpdateCitiesStatus = async (req, res) => {
  try {
    const { cityIds, isActive } = req.body;
    
    if (!Array.isArray(cityIds) || cityIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "City IDs array is required"
      });
    }
    
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean"
      });
    }
    
    const result = await City.updateMany(
      { _id: { $in: cityIds } },
      { $set: { isActive } }
    );
    
    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} cities updated successfully`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Public: Get active cities only (no authentication)
export const getPublicActiveCities = async (req, res) => {
  try {
    const cities = await City.find({ isActive: true })
      .select(
        "cityName cityImage pinCode totalLocalAreas proCount isActive"
      )
      .sort({ cityName: 1 });

    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities,
    });
  } catch (error) {
    console.error("Public cities error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    }); 
  }
};
 
// Public: Search cities
export const publicSearchCities = async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || query.trim() === '') {
      return res.status(400).json({
        success: false,
        message: "Search query is required"
      });
    }
    
    const cities = await City.find({
      isActive: true,
      cityName: { $regex: query, $options: 'i' }
    })
    .select('cityName pinCode totalLocalAreas')
    .sort({ cityName: 1 })
    .limit(20);
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Public: Get city by ID
export const getPublicCityById = async (req, res) => {
  try {
    const city = await City.findById(req.params.id)
      .select('cityName pinCode totalLocalAreas isActive areas');
    
    if (!city || !city.isActive) {
      return res.status(404).json({
        success: false,
        message: "City not found or inactive"
      });
    }
    
    res.status(200).json({
      success: true,
      data: city
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Public: Get areas by city ID
export const getPublicAreasByCity = async (req, res) => {
  try {
    const city = await City.findById(req.params.id);
    
    if (!city || !city.isActive) {
      return res.status(404).json({
        success: false,
        message: "City not found or inactive"
      });
    }
    
    // Filter only active areas
    const activeAreas = city.areas.filter(area => area.status === 'active');
    
    res.status(200).json({
      success: true,
      count: activeAreas.length,
      data: activeAreas
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const detectUserCity = async (req, res) => {
  try {
    // Get visitor IP
    let ip =
      req.headers["x-forwarded-for"] ||
      req.headers["x-real-ip"] ||
      req.socket.remoteAddress ||
      req.connection.remoteAddress;

    if (Array.isArray(ip)) {
      ip = ip[0];
    }

    if (ip?.includes(",")) {
      ip = ip.split(",")[0].trim();
    }

    if (ip?.startsWith("::ffff:")) {
      ip = ip.replace("::ffff:", "");
    }

    console.log("Visitor IP:", ip);

    // Localhost cannot be detected
    if (
      ip === "::1" ||
      ip === "127.0.0.1" ||
      ip === "::ffff:127.0.0.1"
    ) {
      return res.json({
        success: false,
        message: "Running on localhost.",
      });
    }

    // Lookup city
const geo = geoip.lookup(ip);    

    console.log("Geo Result:", geo);

    if (!geo) {
      return res.json({
        success: false,
        message: "Geo lookup failed.",
      });
    }

    if (!geo.city) {
      return res.json({
        success: false,
        message: "City not found from IP.",
      });
    }

    console.log("Detected Geo City:", geo.city);

    const city = await City.findOne({
      cityName: {
        $regex: `^${geo.city}$`,
        $options: "i",
      },
      isActive: true,
    });

    console.log("Mongo Result:", city);

    if (!city) {
      return res.json({
        success: false,
        message: `City '${geo.city}' not found in database.`,
      });
    }

    return res.json({
      success: true,
      data: city,
    });
  } catch (err) {
    console.error("Detect City Error:", err);

    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

export const detectCity = async (req, res) => {
  try {
    const { cityName } = req.body;

    if (!cityName) {
      return res.status(400).json({
        success: false,
        message: "cityName is required",
      });
    }

    const city = await City.findOne({
      cityName: {
        $regex: `^${cityName}$`,
        $options: "i",
      },
      isActive: true,
    });

    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    res.status(200).json({
      success: true,
      data: city,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
// [SERVER] routes/servicePageRoutes.js

import express from "express";
import upload from "../middleware/upload.js";

import {
  createServicePage,
  getServicePageByBasicInfoSlug,
  getAllServicePages,
  searchServicePages,
  getServicePageById,
  updateServicePage,
  deleteServicePage
} from "../controller/pages/servicePageController.js";


const router = express.Router();


// =================================
// PUBLIC SERVICE PAGE BY SLUG
// =================================

router.get(
  "/slug/:slugUrl",
  getServicePageByBasicInfoSlug
);



// =================================
// SEARCH SERVICE PAGES (type-ahead)
// Must be registered BEFORE "/:id" — otherwise Express treats
// "search" itself as the :id param and this route never gets hit.
// =================================

router.get(
  "/search",
  searchServicePages
);



// =================================
// GET ALL SERVICE PAGES
// =================================

router.get(
  "/",
  getAllServicePages
);



// =================================
// CREATE SERVICE PAGE
// =================================

router.post(
  "/",
  createServicePage
);



// =================================
// GET SERVICE BY ID
// =================================

router.get(
  "/:id",
  getServicePageById
);



// =================================
// UPDATE SERVICE
// =================================

router.put(
  "/:id",
  upload.any(),
  updateServicePage
);


// =================================
// DELETE SERVICE
// =================================

router.delete(
  "/:id",
  deleteServicePage
);




// =================================
// TEMP SERVICE DATA API
// (Moved from services/route.js)
// =================================

router.get(
  "/events/list",
  async(req,res)=>{

    try{

      const services = [
        {
          id:"1",
          category:"CORPORATE",
          title:"Product Launch Events",
          description:
          "High-impact unveilings, media interactions, and experiential brand activations.",

          eventsCount:"195+ Events",

          timeline:"30-90 Days",

          startingPrice:"From 2.5L",

          includedServices:[
            "Photography",
            "Decoration",
            "Catering",
            "AV Systems"
          ],

          rating:4.9,

          reviewCount:230
        }
      ];


      res.status(200).json({
        success:true,
        data:services
      });


    }
    catch(error){

      res.status(500).json({
        success:false,
        message:"Failed to fetch services"
      });

    }

  }
);




// =================================
// CREATE EVENT SERVICE
// =================================

router.post(
 "/events",
 async(req,res)=>{

  try{

    const body=req.body;


    res.status(201).json({

      success:true,

      message:"Service Created",

      data:body

    });


  }
  catch(error){

    res.status(500).json({

      success:false,

      message:"Failed to save service"

    });

  }

 }
);



export default router;
import express from "express";

import {

 createSubService,
 getAllSubServices,
 getSubServiceById,
 updateSubService,
 deleteSubService

} from "../controller/subServiceController.js";


const router = express.Router();



router.post(
 "/",
 createSubService
);


router.get(
 "/",
 getAllSubServices
);


router.get(
 "/:id",
 getSubServiceById
);


router.put(
 "/:id",
 updateSubService
);


router.delete(
 "/:id",
 deleteSubService
);


export default router;
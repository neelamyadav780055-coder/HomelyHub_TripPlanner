import express from "express";
import {
  getProperties,
  getProperty,
  getMyProperties,
  createProperty,
} from "../controllers/propertyController.js";
import { protect } from "../controllers/authController.js";

const propertyRouter = express.Router()

propertyRouter.route("/").get(getProperties).post(protect, createProperty)
propertyRouter.route("/my-properties").get(protect, getMyProperties)
propertyRouter.route("/:id").get(getProperty)

export{propertyRouter};
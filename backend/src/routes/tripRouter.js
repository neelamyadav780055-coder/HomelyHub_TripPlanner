import express from "express";
import { getTripPlan } from "../controllers/tripController.js";

const tripRouter = express.Router();

tripRouter.post("/", getTripPlan);

export { tripRouter };

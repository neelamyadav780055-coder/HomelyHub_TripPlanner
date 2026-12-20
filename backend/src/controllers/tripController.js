import { Property } from "../Models/PropertyModel.js";
import { planTrip } from "../ai/tripPlanner.js";

const getTripPlan = async (req, res) => {
  try {
    const { destination, budget, days, people, interests } = req.body;
    const normalizedDestination = String(destination || "").trim();
    const budgetNumber = Number(budget);
    const daysNumber = Number(days);
    const peopleNumber = Number(people);

    if (
      !normalizedDestination ||
      !Number.isFinite(budgetNumber) ||
      budgetNumber <= 0 ||
      !Number.isInteger(daysNumber) ||
      daysNumber < 1 ||
      !Number.isInteger(peopleNumber) ||
      peopleNumber < 1
    ) {
      return res.status(400).json({
        status: "Fail",
        message: "Please provide a valid destination, budget, days and people",
      });
    }

    const plan = await planTrip({
      destination: normalizedDestination,
      budget: budgetNumber,
      days: daysNumber,
      people: peopleNumber,
      interests: Array.isArray(interests) ? interests : [],
    });

    const perNight = budgetNumber / daysNumber;
    const destinationSearch = normalizedDestination
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const properties = await Property.find({
      price: { $lte: perNight },
      maximumGuest: { $gte: peopleNumber },
      $or: [
        { "address.city": { $regex: destinationSearch, $options: "i" } },
        { "address.state": { $regex: destinationSearch, $options: "i" } },
        { "address.area": { $regex: destinationSearch, $options: "i" } },
      ],
    })
      .sort({ price: 1 })
      .limit(12);

    res.status(200).json({
      status: "Success",
      data: { plan, properties, perNight },
    });
  } catch (error) {
    console.error("Error creating trip plan:", error);
    res.status(500).json({
      status: "Fail",
      message: error.message || "Could not create a trip plan",
    });
  }
};

export { getTripPlan };

import { generatePropertyDescription } from "../ai/generateDescription.js";

const generateDescription = async (req, res) => {
  try {
    const {
      propertyName,
      extraInfo,
      propertyType,
      roomType,
      maximumGuest,
      amenities,
      price,
      address,
    } = req.body;

    if (!String(propertyName || "").trim()) {
      return res.status(400).json({
        status: "Fail",
        message: "Property name is required",
      });
    }

    const description = await generatePropertyDescription({
      propertyName,
      extraInfo,
      propertyType,
      roomType,
      maximumGuest,
      amenities,
      price,
      address,
    });

    res.status(200).json({
      status: "Success",
      data: { description },
    });
  } catch (error) {
    console.error("Error generating property description:", error);
    res.status(500).json({
      status: "Fail",
      message: error.message || "Could not generate a property description",
    });
  }
};

export { generateDescription };

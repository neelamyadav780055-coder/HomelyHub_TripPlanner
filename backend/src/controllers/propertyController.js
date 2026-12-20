//get all properties
//get property based on id


import {Property} from "../Models/PropertyModel.js";
import {User} from "../Models/userModel.js";
import {APIFeatures} from "../utils/APIFeatures.js";
import imagekit from "../utils/ImagekitIO.js";

//getting all the properties
const getProperties = async(req,res)=>{
    try{
       const features = new APIFeatures(Property.find(),req.query)
       .filter()
       .search()
       .paginate();

       const AllProperties = await Property.find();
       
       const doc = await features.query;

       res.status(200).json({
        status:"Success",
        no_of_responses:doc.length,
        data:doc
       })
    }catch(error){
        console.error("Error searching properties:",error)
            res.status(500).json({error:"Internal server Error"})
    }
}

//get property by id
const getProperty = async(req,res)=>{
    try{
       const property = await Property.findById(req.params.id);
       if (!property) {
         return res.status(404).json({status:"Fail", message:"Property not found"});
       }
       const propertyObject = property.toObject();
       if (propertyObject.userId) {
         const owner = await User.findById(propertyObject.userId).select("upiId");
         propertyObject.upiId = owner?.upiId || propertyObject.upiId || "";
       }

       res.status(200).json({
       status:"Success",
       data:propertyObject,
       })
    }catch(error){
       res.status(404).json({
        status:"Fail",
        message:error.message
       })
    }
}

const getMyProperties = async (req, res) => {
    try {
        const properties = await Property.find({ userId: req.user._id });
        const propertyData = properties.map((property) => {
            const data = property.toObject();
            data.upiId = req.user.upiId || data.upiId || "";
            return data;
        });

        res.status(200).json({
            status: "Success",
            no_of_responses: propertyData.length,
            data: propertyData
        });
    } catch (error) {
        console.error("Error fetching user's properties:", error);
        res.status(500).json({
            status: "Fail",
            message: "Could not fetch your properties"
        });
    }
};

const createProperty = async (req, res) => {
  try {
    const upiId = String(req.user.upiId || req.body.upiId || "").trim();
    if (upiId && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(upiId)) {
      return res.status(400).json({
        status: "Fail",
        message: "Please enter a valid UPI ID for this property",
      });
    }

    const property = await Property.create({
      propertyName:req.body.propertyName,
      description:req.body.description,
      propertyType:req.body.propertyType,
      roomType:req.body.roomType,
      extraInfo:req.body.extraInfo,
      images:req.body.images,
      address:req.body.address,
      amenities:req.body.amenities,
      checkInTime:req.body.checkInTime,
      checkOutTime:req.body.checkOutTime,
      maximumGuest:req.body.maximumGuest,
      price:req.body.price,
      upiId,
      userId: req.user._id,
    });

    res.status(201).json({
      status: "Success",
      data: property,
    });
  } catch (error) {
    res.status(400).json({
      status: "Fail",
      message: error.message,
    });
  }
};

export{
    getProperties,
    getProperty,
    getMyProperties,
    createProperty
};
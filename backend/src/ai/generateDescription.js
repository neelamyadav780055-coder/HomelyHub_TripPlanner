import groq from "./aiClient.js";

const systemPrompt = `You are a professional property description writer for HomelyHub, a holiday rental website in India.

Write a warm, accurate, and attractive description of the property for guests.

Rules:
1. Use only the property details provided by the user.
2. Do not invent amenities, nearby attractions, facilities, or claims.
3. Keep the description between 80 and 140 words.
4. Use simple, friendly, natural English.
5. Mention the property type, room type, location, capacity, amenities, and house rules when provided.
6. Do not use emojis or exaggerated marketing claims.
7. Reply with plain description text only.`;

const generatePropertyDescription = async (property) => {
  const amenities =
    Array.isArray(property.amenities) && property.amenities.length
      ? property.amenities
          .map((amenity) =>
            typeof amenity === "string" ? amenity : amenity.name
          )
          .filter(Boolean)
          .join(", ")
      : "Not specified";

  const address = property.address || {};
  const addressText = [
    address.area,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const propertyInfo = `- Property Name: ${property.propertyName || "Not specified"}
- Property Type: ${property.propertyType || "Not specified"}
- Room Type: ${property.roomType || "Not specified"}
- Maximum Guests: ${property.maximumGuest || "Not specified"}
- Amenities: ${amenities}
- Location: ${addressText || "Not specified"}
- Price per Night: ${property.price ? `Rs ${property.price}` : "Not specified"}
- Extra Information: ${property.extraInfo || "Not specified"}`;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      max_tokens: 600,
      temperature: 0.6,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: propertyInfo },
      ],
    });

    const description = completion.choices?.[0]?.message?.content?.trim();
    if (description) {
      return description;
    }
  }

  throw new Error("The AI returned an empty property description");
};

export { generatePropertyDescription };

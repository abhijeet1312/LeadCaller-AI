const express = require("express");
const supabase = require("../config/supabase");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

// GET /api/listings
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("listings")
      .select("*, leads(count)")
      .eq("broker_id", req.brokerId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json({ listings: data });
  } catch (err) {
    console.error("Fetch listings error:", err);
    res.status(500).json({ error: "Failed to fetch listings" });
  }
});

// GET /api/listings/:id
router.get("/:id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .single();

    if (error) throw error;
    res.json({ listing: data });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch listing" });
  }
});

// POST /api/listings
router.post("/", async (req, res) => {
  try {
    const {
      title, property_type, location, city, price,
      area_sqft, amenities, description, qualification_questions
    } = req.body;

    const { data, error } = await supabase
      .from("listings")
      .insert({
        broker_id: req.brokerId,
        title,
        property_type,
        location,
        city,
        price,
        area_sqft: area_sqft || null,
        amenities: amenities || [],
        description: description || "",
        qualification_questions: qualification_questions || [],
      })
      .select()
      .single();

    if (error) throw error;

    // Auto-create agent config for this listing
    await supabase.from("agent_configs").insert({
      broker_id: req.brokerId,
      listing_id: data.id,
    });

    res.json({ listing: data });
  } catch (err) {
    console.error("Create listing error:", err);
    res.status(500).json({ error: "Failed to create listing" });
  }
});

// PUT /api/listings/:id
router.put("/:id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("listings")
      .update({ ...req.body, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .select()
      .single();

    if (error) throw error;
    res.json({ listing: data });
  } catch (err) {
    res.status(500).json({ error: "Failed to update listing" });
  }
});

// DELETE /api/listings/:id
router.delete("/:id", async (req, res) => {
  try {
    const { error } = await supabase
      .from("listings")
      .delete()
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId);

    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete listing" });
  }
});

module.exports = router;

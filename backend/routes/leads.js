const express = require("express");
const supabase = require("../config/supabase");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

// GET /api/leads
router.get("/", async (req, res) => {
  try {
    const { status, listing_id, search } = req.query;

    let query = supabase
      .from("leads")
      .select("*, listings(title, property_type, location, price), calls(count)")
      .eq("broker_id", req.brokerId)
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status);
    if (listing_id) query = query.eq("listing_id", listing_id);
    if (search) query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);

    const { data, error } = await query;
    if (error) throw error;
    res.json({ leads: data });
  } catch (err) {
    console.error("Fetch leads error:", err);
    res.status(500).json({ error: "Failed to fetch leads" });
  }
});

// GET /api/leads/stats
router.get("/stats", async (req, res) => {
  try {
    const { data: leads, error } = await supabase
      .from("leads")
      .select("status, qualification_score, created_at, budget_max")
      .eq("broker_id", req.brokerId);

    if (error) throw error;

    const today = new Date().toISOString().split("T")[0];
    const todayLeads = leads.filter((l) => l.created_at?.startsWith(today));

    const stats = {
      total: leads.length,
      today: todayLeads.length,
      hot: leads.filter((l) => l.status === "hot").length,
      warm: leads.filter((l) => l.status === "warm").length,
      cold: leads.filter((l) => l.status === "cold").length,
      new: leads.filter((l) => l.status === "new").length,
      calling: leads.filter((l) => l.status === "calling").length,
      converted: leads.filter((l) => l.status === "converted").length,
      lost: leads.filter((l) => l.status === "lost").length,
      avg_score: leads.length
        ? Math.round(leads.reduce((a, l) => a + (l.qualification_score || 0), 0) / leads.length)
        : 0,
      potential_value: leads
        .filter((l) => ["hot", "warm"].includes(l.status))
        .reduce((a, l) => a + (l.budget_max || 0), 0),
    };

    res.json({ stats });
  } catch (err) {
    console.error("Stats error:", err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

// GET /api/leads/:id
router.get("/:id", async (req, res) => {
  try {
    const { data: lead, error } = await supabase
      .from("leads")
      .select("*, listings(title, property_type, location, price)")
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .single();

    if (error) throw error;

    // Also get calls for this lead
    const { data: calls } = await supabase
      .from("calls")
      .select("*")
      .eq("lead_id", req.params.id)
      .order("started_at", { ascending: false });

    res.json({ lead, calls: calls || [] });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch lead" });
  }
});

// POST /api/leads
router.post("/", async (req, res) => {
  try {
    const { name, phone, email, listing_id, source } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: "Name and phone are required" });
    }

    const { data, error } = await supabase
      .from("leads")
      .insert({
        broker_id: req.brokerId,
        name,
        phone,
        email: email || "",
        listing_id: listing_id || null,
        source: source || "manual",
      })
      .select("*, listings(title, property_type, location, price)")
      .single();

    if (error) throw error;
    res.json({ lead: data });
  } catch (err) {
    console.error("Create lead error:", err);
    res.status(500).json({ error: "Failed to create lead" });
  }
});

// PUT /api/leads/:id
router.put("/:id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("leads")
      .update({ ...req.body, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .select("*, listings(title, property_type, location, price)")
      .single();

    if (error) throw error;
    res.json({ lead: data });
  } catch (err) {
    res.status(500).json({ error: "Failed to update lead" });
  }
});

// PUT /api/leads/:id/status
router.put("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const { data, error } = await supabase
      .from("leads")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .select()
      .single();

    if (error) throw error;
    res.json({ lead: data });
  } catch (err) {
    res.status(500).json({ error: "Failed to update status" });
  }
});

// DELETE /api/leads/:id
router.delete("/:id", async (req, res) => {
  try {
    const { error } = await supabase
      .from("leads")
      .delete()
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId);

    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete lead" });
  }
});

module.exports = router;

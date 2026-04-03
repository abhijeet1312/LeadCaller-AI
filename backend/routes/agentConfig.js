const express = require("express");
const supabase = require("../config/supabase");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

// GET /api/agent-config/:listing_id
router.get("/:listing_id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("agent_configs")
      .select("*")
      .eq("listing_id", req.params.listing_id)
      .eq("broker_id", req.brokerId)
      .single();

    if (error && error.code === "PGRST116") {
      // Not found - create default
      const { data: newConfig, error: createErr } = await supabase
        .from("agent_configs")
        .insert({
          broker_id: req.brokerId,
          listing_id: req.params.listing_id,
        })
        .select()
        .single();

      if (createErr) throw createErr;
      return res.json({ config: newConfig });
    }

    if (error) throw error;
    res.json({ config: data });
  } catch (err) {
    console.error("Fetch config error:", err);
    res.status(500).json({ error: "Failed to fetch agent config" });
  }
});

// PUT /api/agent-config/:listing_id
router.put("/:listing_id", async (req, res) => {
  try {
    const {
      agent_name, agent_tone, language,
      working_hours_start, working_hours_end,
      max_call_duration_seconds, follow_up_days,
      custom_questions, custom_intro
    } = req.body;

    const updateData = { updated_at: new Date().toISOString() };
    if (agent_name !== undefined) updateData.agent_name = agent_name;
    if (agent_tone !== undefined) updateData.agent_tone = agent_tone;
    if (language !== undefined) updateData.language = language;
    if (working_hours_start !== undefined) updateData.working_hours_start = working_hours_start;
    if (working_hours_end !== undefined) updateData.working_hours_end = working_hours_end;
    if (max_call_duration_seconds !== undefined) updateData.max_call_duration_seconds = max_call_duration_seconds;
    if (follow_up_days !== undefined) updateData.follow_up_days = follow_up_days;
    if (custom_questions !== undefined) updateData.custom_questions = custom_questions;
    if (custom_intro !== undefined) updateData.custom_intro = custom_intro;

    const { data, error } = await supabase
      .from("agent_configs")
      .update(updateData)
      .eq("listing_id", req.params.listing_id)
      .eq("broker_id", req.brokerId)
      .select()
      .single();

    if (error) throw error;
    res.json({ config: data });
  } catch (err) {
    console.error("Update config error:", err);
    res.status(500).json({ error: "Failed to update agent config" });
  }
});

module.exports = router;

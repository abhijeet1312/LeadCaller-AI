const express = require("express");
const axios = require("axios");
const supabase = require("../config/supabase");
const auth = require("../middleware/auth");

const router = express.Router();

// ============================================
// BOLNA VOICE AGENT INTEGRATION
// ============================================

// POST /api/calls/initiate - Trigger a call to a lead
router.post("/initiate", auth, async (req, res) => {
  try {
    const { lead_id } = req.body;

    // Get lead + listing details
    const { data: lead, error: leadErr } = await supabase
      .from("leads")
      .select("*, listings(*)")
      .eq("id", lead_id)
      .eq("broker_id", req.brokerId)
      .single();

    if (leadErr || !lead) {
      return res.status(404).json({ error: "Lead not found" });
    }

    // Get agent config for this listing
    let agentConfig = null;
    if (lead.listing_id) {
      const { data } = await supabase
        .from("agent_configs")
        .select("*")
        .eq("listing_id", lead.listing_id)
        .eq("broker_id", req.brokerId)
        .single();
      agentConfig = data;
    }

    // Build dynamic prompt for Bolna agent
    const listing = lead.listings;
    const promptContext = buildAgentPrompt(lead, listing, agentConfig);

    // Update lead status to calling
    await supabase
      .from("leads")
      .update({ status: "calling", updated_at: new Date().toISOString() })
      .eq("id", lead_id);

    // Create call record
    const { data: call, error: callErr } = await supabase
      .from("calls")
      .insert({
        lead_id,
        broker_id: req.brokerId,
        listing_id: lead.listing_id,
        call_type: "qualification",
        status: "initiated",
      })
      .select()
      .single();

    if (callErr) throw callErr;

    // Trigger Bolna call
    const phone = lead.phone.startsWith("+") ? lead.phone : `+91${lead.phone.replace(/^0/, "")}`;
    try {
      const agentName = agentConfig?.agent_name || "Priya";
      const bolnaPayload = {
          agent_id: process.env.BOLNA_AGENT_ID,
          recipient_phone_number: phone,
          user_data: {
            agent_name: agentName,
            lead_name: lead.name,
            lead_phone: lead.phone,
            lead_source: lead.source || "website",
            listing_title: listing?.title || "",
            listing_type: listing?.property_type || "",
            listing_location: listing ? `${listing.location}, ${listing.city}` : "",
            listing_price: listing ? `₹${(listing.price / 100000).toFixed(1)} Lakhs` : "",
            listing_area: listing?.area_sqft ? `${listing.area_sqft} sqft` : "",
            language: agentConfig?.language || "english",
            tone: agentConfig?.agent_tone || "professional",
          },
          agent_config: {
            task: promptContext,
          },
          metadata: {
            call_id: call.id,
            lead_id: lead.id,
            broker_id: req.brokerId,
            listing_id: lead.listing_id,
          },
      };
      console.log("Bolna payload:", JSON.stringify(bolnaPayload, null, 2));
      const bolnaResponse = await axios.post(
        `${process.env.BOLNA_BASE_URL}/call`,
        bolnaPayload,
        {
          headers: {
            Authorization: `Bearer ${process.env.BOLNA_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("Bolna response:", JSON.stringify(bolnaResponse.data, null, 2));
      const bolnaCallId = bolnaResponse.data.execution_id || bolnaResponse.data.run_id || bolnaResponse.data.call_id;
      // Update call with Bolna execution ID
      await supabase
        .from("calls")
        .update({
          bolna_call_id: bolnaCallId,
          status: "ringing",
        })
        .eq("id", call.id);

      res.json({
        success: true,
        call_id: call.id,
        bolna_call_id: bolnaCallId,
      });
    } catch (bolnaErr) {
      console.error("Bolna API error:", JSON.stringify(bolnaErr.response?.data || bolnaErr.message, null, 2));
      console.error("Bolna request URL:", `${process.env.BOLNA_BASE_URL}/call`);
      console.error("Bolna request body:", JSON.stringify({ agent_id: process.env.BOLNA_AGENT_ID, recipient_phone_number: phone }, null, 2));
      console.error("Bolna status code:", bolnaErr.response?.status);

      // Update call as failed
      await supabase
        .from("calls")
        .update({ status: "failed" })
        .eq("id", call.id);

      // Revert lead status
      await supabase
        .from("leads")
        .update({ status: "new" })
        .eq("id", lead_id);

      res.status(500).json({
        error: "Failed to initiate call via Bolna",
        details: bolnaErr.response?.data?.message || bolnaErr.message,
      });
    }
  } catch (err) {
    console.error("Initiate call error:", err);
    res.status(500).json({ error: "Failed to initiate call" });
  }
});

// POST /api/calls/webhook - Bolna webhook callback
router.post("/webhook", async (req, res) => {
  try {
    console.log("Bolna webhook received:", JSON.stringify(req.body, null, 2));

    const {
      call_id,
      status,
      transcript,
      summary,
      duration,
      recording_url,
      metadata,
      extracted_data,
    } = req.body;

    // Find our call record
    let callQuery = supabase.from("calls").select("*");

    if (metadata?.call_id) {
      callQuery = callQuery.eq("id", metadata.call_id);
    } else if (call_id) {
      callQuery = callQuery.eq("bolna_call_id", call_id);
    }

    const { data: call, error: callErr } = await callQuery.single();

    if (callErr || !call) {
      console.error("Call not found for webhook:", { call_id, metadata });
      return res.status(200).json({ received: true });
    }

    // Update call record
    const callUpdate = {
      status: mapBolnaStatus(status),
      ended_at: new Date().toISOString(),
    };

    if (transcript) callUpdate.transcript = transcript;
    if (summary) callUpdate.summary = summary;
    if (duration) callUpdate.duration_seconds = duration;
    if (recording_url) callUpdate.recording_url = recording_url;

    // Parse qualification data from Bolna's extracted data
    if (extracted_data) {
      callUpdate.qualification_answers = extracted_data;
      callUpdate.sentiment = extracted_data.sentiment || "neutral";

      if (extracted_data.flagged_moments) {
        callUpdate.flagged_moments = extracted_data.flagged_moments;
      }
    }

    await supabase.from("calls").update(callUpdate).eq("id", call.id);

    // Update lead based on call results
    if (extracted_data && call.lead_id) {
      const leadUpdate = {
        updated_at: new Date().toISOString(),
      };

      // Map qualification score
      if (extracted_data.qualification_score !== undefined) {
        leadUpdate.qualification_score = extracted_data.qualification_score;
      }

      // Map status based on score
      if (extracted_data.qualification_score >= 70) {
        leadUpdate.status = "hot";
      } else if (extracted_data.qualification_score >= 40) {
        leadUpdate.status = "warm";
      } else if (status === "completed") {
        leadUpdate.status = "cold";
      }

      // Map extracted fields
      if (extracted_data.budget_min) leadUpdate.budget_min = extracted_data.budget_min;
      if (extracted_data.budget_max) leadUpdate.budget_max = extracted_data.budget_max;
      if (extracted_data.preferred_location) leadUpdate.preferred_location = extracted_data.preferred_location;
      if (extracted_data.timeline) leadUpdate.timeline = extracted_data.timeline;
      if (extracted_data.loan_status) leadUpdate.loan_status = extracted_data.loan_status;
      if (extracted_data.notes) leadUpdate.notes = extracted_data.notes;

      // Set follow up for warm leads
      if (leadUpdate.status === "warm") {
        const followUp = new Date();
        followUp.setDate(followUp.getDate() + 3);
        leadUpdate.follow_up_date = followUp.toISOString();
      }

      await supabase.from("leads").update(leadUpdate).eq("id", call.lead_id);
    }

    // If call failed / no answer, update lead status back
    if (["failed", "no_answer"].includes(mapBolnaStatus(status))) {
      await supabase
        .from("leads")
        .update({ status: "new", updated_at: new Date().toISOString() })
        .eq("id", call.lead_id);
    }

    // Log analytics event
    await supabase.from("analytics_events").insert({
      broker_id: call.broker_id,
      event_type: "call_completed",
      event_data: {
        call_id: call.id,
        lead_id: call.lead_id,
        status: mapBolnaStatus(status),
        duration,
        qualification_score: extracted_data?.qualification_score,
      },
    });

    res.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    res.status(200).json({ received: true }); // Always 200 for webhooks
  }
});

// POST /api/calls/sync-all - Sync all pending calls and reset stuck leads
router.post("/sync-all", auth, async (req, res) => {
  try {
    // Get all ringing/initiated calls for this broker
    const { data: pendingCalls } = await supabase
      .from("calls")
      .select("*")
      .eq("broker_id", req.brokerId)
      .in("status", ["ringing", "initiated"]);

    let synced = 0, reset = 0;

    for (const call of (pendingCalls || [])) {
      if (call.bolna_call_id) {
        try {
          const bolnaRes = await axios.get(
            `${process.env.BOLNA_BASE_URL}/executions/${call.bolna_call_id}`,
            { headers: { Authorization: `Bearer ${process.env.BOLNA_API_KEY}` } }
          );
          const b = bolnaRes.data;
          const extracted = b.extracted_data || b.agent_extraction || null;
          const duration = b.telephony_data?.duration ? parseInt(b.telephony_data.duration) : (b.conversation_duration ? Math.round(b.conversation_duration) : 0);

          await supabase.from("calls").update({
            status: b.status === "completed" ? "completed" : "completed",
            transcript: b.transcript || null,
            summary: b.summary || null,
            duration_seconds: duration,
            recording_url: b.telephony_data?.recording_url || null,
            ended_at: b.updated_at || new Date().toISOString(),
            qualification_answers: extracted || {},
            sentiment: extracted?.sentiment || null,
          }).eq("id", call.id);

          if (call.lead_id) {
            const leadUpdate = { updated_at: new Date().toISOString() };
            if (extracted?.qualification_score !== undefined) leadUpdate.qualification_score = extracted.qualification_score;
            if ((extracted?.qualification_score || 0) >= 70) leadUpdate.status = "hot";
            else if ((extracted?.qualification_score || 0) >= 40) leadUpdate.status = "warm";
            else leadUpdate.status = "cold";
            if (extracted?.budget_min) leadUpdate.budget_min = extracted.budget_min;
            if (extracted?.budget_max) leadUpdate.budget_max = extracted.budget_max;
            if (extracted?.preferred_location) leadUpdate.preferred_location = extracted.preferred_location;
            if (extracted?.timeline) leadUpdate.timeline = extracted.timeline;
            if (extracted?.loan_status) leadUpdate.loan_status = extracted.loan_status;
            await supabase.from("leads").update(leadUpdate).eq("id", call.lead_id);
          }
          synced++;
        } catch (e) {
          // If Bolna fetch fails, reset lead to new
          await supabase.from("calls").update({ status: "completed" }).eq("id", call.id);
          if (call.lead_id) await supabase.from("leads").update({ status: "new", updated_at: new Date().toISOString() }).eq("id", call.lead_id);
          reset++;
        }
      } else {
        // No bolna_call_id — mark call completed and reset lead
        await supabase.from("calls").update({ status: "completed" }).eq("id", call.id);
        if (call.lead_id) await supabase.from("leads").update({ status: "new", updated_at: new Date().toISOString() }).eq("id", call.lead_id);
        reset++;
      }
    }

    res.json({ success: true, synced, reset, total: (pendingCalls || []).length });
  } catch (err) {
    console.error("Sync-all error:", err);
    res.status(500).json({ error: "Failed to sync all calls" });
  }
});

// POST /api/calls/:id/sync - Fetch latest results from Bolna and update DB
router.post("/:id/sync", auth, async (req, res) => {
  try {
    const { data: call, error } = await supabase
      .from("calls")
      .select("*")
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .single();

    if (error || !call) return res.status(404).json({ error: "Call not found" });
    if (!call.bolna_call_id) return res.status(400).json({ error: "No Bolna execution ID stored for this call" });

    const bolnaRes = await axios.get(
      `${process.env.BOLNA_BASE_URL}/executions/${call.bolna_call_id}`,
      { headers: { Authorization: `Bearer ${process.env.BOLNA_API_KEY}` } }
    );

    const b = bolnaRes.data;
    const extracted = b.extracted_data || b.agent_extraction || null;
    const duration = b.telephony_data?.duration ? parseInt(b.telephony_data.duration) : (b.conversation_duration ? Math.round(b.conversation_duration) : 0);
    const recordingUrl = b.telephony_data?.recording_url || null;

    const callUpdate = {
      status: b.status === "completed" ? "completed" : b.status === "failed" ? "failed" : "completed",
      transcript: b.transcript || null,
      summary: b.summary || null,
      duration_seconds: duration,
      recording_url: recordingUrl,
      ended_at: b.updated_at || new Date().toISOString(),
    };

    if (extracted) {
      callUpdate.qualification_answers = extracted;
      callUpdate.sentiment = extracted.sentiment || null;
      if (extracted.flagged_moments) callUpdate.flagged_moments = extracted.flagged_moments;
    }

    await supabase.from("calls").update(callUpdate).eq("id", call.id);

    // Update lead status based on qualification score
    if (extracted && call.lead_id) {
      const leadUpdate = { updated_at: new Date().toISOString() };
      if (extracted.qualification_score !== undefined) leadUpdate.qualification_score = extracted.qualification_score;
      if (extracted.qualification_score >= 70) leadUpdate.status = "hot";
      else if (extracted.qualification_score >= 40) leadUpdate.status = "warm";
      else if (callUpdate.status === "completed") leadUpdate.status = "cold";
      if (extracted.budget_min) leadUpdate.budget_min = extracted.budget_min;
      if (extracted.budget_max) leadUpdate.budget_max = extracted.budget_max;
      if (extracted.preferred_location) leadUpdate.preferred_location = extracted.preferred_location;
      if (extracted.timeline) leadUpdate.timeline = extracted.timeline;
      if (extracted.loan_status) leadUpdate.loan_status = extracted.loan_status;
      if (extracted.notes) leadUpdate.notes = extracted.notes;
      await supabase.from("leads").update(leadUpdate).eq("id", call.lead_id);
    }

    const { data: updated } = await supabase
      .from("calls")
      .select("*, leads(name, phone, email), listings(title, property_type, location, price)")
      .eq("id", call.id)
      .single();

    res.json({ success: true, call: updated });
  } catch (err) {
    console.error("Sync error:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to sync call results" });
  }
});

// GET /api/calls - Get all calls
router.get("/", auth, async (req, res) => {
  try {
    const { lead_id, limit } = req.query;

    let query = supabase
      .from("calls")
      .select("*, leads(name, phone), listings(title)")
      .eq("broker_id", req.brokerId)
      .order("started_at", { ascending: false });

    if (lead_id) query = query.eq("lead_id", lead_id);
    if (limit) query = query.limit(parseInt(limit));

    const { data, error } = await query;
    if (error) throw error;
    res.json({ calls: data });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch calls" });
  }
});

// GET /api/calls/:id
router.get("/:id", auth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("calls")
      .select("*, leads(name, phone, email), listings(title, property_type, location, price)")
      .eq("id", req.params.id)
      .eq("broker_id", req.brokerId)
      .single();

    if (error) throw error;
    res.json({ call: data });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch call" });
  }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

function buildAgentPrompt(lead, listing, agentConfig) {
  const agentName = agentConfig?.agent_name || "Priya";
  const tone = agentConfig?.agent_tone || "professional";
  const language = agentConfig?.language || "english";
  const customIntro = agentConfig?.custom_intro || "";
  const customQuestions = agentConfig?.custom_questions || [];

  let listingInfo = "";
  if (listing) {
    listingInfo = `
Property Details:
- Title: ${listing.title}
- Type: ${listing.property_type}
- Location: ${listing.location}, ${listing.city}
- Price: ₹${(listing.price / 100000).toFixed(1)} Lakhs
- Area: ${listing.area_sqft || "Not specified"} sqft
- Amenities: ${listing.amenities?.join(", ") || "Standard"}
- Description: ${listing.description || ""}
    `;
  }

  const customQuestionsStr = customQuestions.length
    ? `\nAdditional questions to ask:\n${customQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`
    : "";

  return `
You are ${agentName}, a ${tone} real estate assistant calling on behalf of a property broker.

${customIntro ? `Special intro: ${customIntro}` : ""}

You are calling ${lead.name} who enquired about a property listing.
Lead's phone: ${lead.phone}
Lead source: ${lead.source}

${listingInfo}

YOUR TASK:
1. Greet the lead warmly and confirm they enquired about the property
2. Ask these qualification questions naturally in conversation:
   - Are you actively looking to buy in the next 1-3 months, or just exploring?
   - What is your budget range?
   - Which locations are you considering?
   - Have you arranged financing / got a home loan pre-approved?
   - Would you be interested in scheduling a site visit?
${customQuestionsStr}

3. Based on their answers, determine:
   - qualification_score (0-100): How ready this buyer is
   - budget_min and budget_max (in rupees)
   - preferred_location
   - timeline (e.g., "1 month", "3 months", "6 months", "just exploring")
   - loan_status: "approved", "in_process", "not_applied", or "not_needed"
   - sentiment: "positive", "neutral", or "negative"
   - notes: any important details mentioned

SCORING GUIDE:
- 80-100 (HOT): Ready to buy within 1 month, loan approved, budget matches, wants site visit
- 50-79 (WARM): Interested but 2-3 months out, or loan in process, or exploring locations
- 20-49 (COLD): Just browsing, no financing, budget mismatch, or no clear timeline
- 0-19 (JUNK): Wrong number, not interested, spam

RULES:
- Keep the call under 3 minutes
- Be ${tone} but not pushy
- If they're not interested, thank them politely and end
- If they mention comparing with another broker, flag this
- Language preference: ${language}
- Never reveal you are an AI unless directly asked
  `.trim();
}

function mapBolnaStatus(bolnaStatus) {
  const statusMap = {
    completed: "completed",
    ended: "completed",
    failed: "failed",
    busy: "no_answer",
    no_answer: "no_answer",
    voicemail: "no_answer",
    in_progress: "in_progress",
    ringing: "ringing",
  };
  return statusMap[bolnaStatus] || "completed";
}

module.exports = router;

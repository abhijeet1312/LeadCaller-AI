const express = require("express");
const supabase = require("../config/supabase");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

// GET /api/analytics/overview
router.get("/overview", async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    // Get leads
    const { data: leads } = await supabase
      .from("leads")
      .select("status, qualification_score, created_at, source, budget_max, listing_id")
      .eq("broker_id", req.brokerId)
      .gte("created_at", since.toISOString());

    // Get calls
    const { data: calls } = await supabase
      .from("calls")
      .select("status, duration_seconds, started_at, sentiment")
      .eq("broker_id", req.brokerId)
      .gte("started_at", since.toISOString());

    // Get listings
    const { data: listings } = await supabase
      .from("listings")
      .select("id, title")
      .eq("broker_id", req.brokerId);

    // Compute analytics
    const totalLeads = leads?.length || 0;
    const totalCalls = calls?.length || 0;
    const completedCalls = calls?.filter((c) => c.status === "completed") || [];
    const avgDuration = completedCalls.length
      ? Math.round(completedCalls.reduce((a, c) => a + (c.duration_seconds || 0), 0) / completedCalls.length)
      : 0;

    // Leads by status
    const statusBreakdown = {};
    ["new", "calling", "hot", "warm", "cold", "converted", "lost"].forEach((s) => {
      statusBreakdown[s] = leads?.filter((l) => l.status === s).length || 0;
    });

    // Leads by source
    const sourceBreakdown = {};
    leads?.forEach((l) => {
      sourceBreakdown[l.source] = (sourceBreakdown[l.source] || 0) + 1;
    });

    // Leads by day (for chart)
    const dailyLeads = {};
    leads?.forEach((l) => {
      const day = l.created_at?.split("T")[0];
      if (day) dailyLeads[day] = (dailyLeads[day] || 0) + 1;
    });

    // Calls by day
    const dailyCalls = {};
    calls?.forEach((c) => {
      const day = c.started_at?.split("T")[0];
      if (day) dailyCalls[day] = (dailyCalls[day] || 0) + 1;
    });

    // Qualification rate
    const qualifiedLeads = leads?.filter((l) => ["hot", "warm"].includes(l.status)).length || 0;
    const qualificationRate = totalLeads ? Math.round((qualifiedLeads / totalLeads) * 100) : 0;

    // Conversion rate
    const convertedLeads = leads?.filter((l) => l.status === "converted").length || 0;
    const conversionRate = totalLeads ? Math.round((convertedLeads / totalLeads) * 100) : 0;

    // Potential revenue
    const potentialRevenue = leads
      ?.filter((l) => ["hot", "warm"].includes(l.status))
      .reduce((a, l) => a + (l.budget_max || 0), 0) || 0;

    // Top performing listings
    const listingPerformance = listings?.map((listing) => {
      const listingLeads = leads?.filter((l) => l.listing_id === listing.id) || [];
      return {
        id: listing.id,
        title: listing.title,
        total_leads: listingLeads.length,
        hot_leads: listingLeads.filter((l) => l.status === "hot").length,
        warm_leads: listingLeads.filter((l) => l.status === "warm").length,
      };
    }).sort((a, b) => b.hot_leads - a.hot_leads) || [];

    // Sentiment breakdown
    const sentimentBreakdown = {
      positive: completedCalls.filter((c) => c.sentiment === "positive").length,
      neutral: completedCalls.filter((c) => c.sentiment === "neutral").length,
      negative: completedCalls.filter((c) => c.sentiment === "negative").length,
    };

    // Peak hours
    const hourBreakdown = {};
    leads?.forEach((l) => {
      const hour = new Date(l.created_at).getHours();
      hourBreakdown[hour] = (hourBreakdown[hour] || 0) + 1;
    });

    res.json({
      analytics: {
        total_leads: totalLeads,
        total_calls: totalCalls,
        completed_calls: completedCalls.length,
        avg_call_duration: avgDuration,
        qualification_rate: qualificationRate,
        conversion_rate: conversionRate,
        potential_revenue: potentialRevenue,
        status_breakdown: statusBreakdown,
        source_breakdown: sourceBreakdown,
        daily_leads: dailyLeads,
        daily_calls: dailyCalls,
        listing_performance: listingPerformance,
        sentiment_breakdown: sentimentBreakdown,
        peak_hours: hourBreakdown,
      },
    });
  } catch (err) {
    console.error("Analytics error:", err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

module.exports = router;

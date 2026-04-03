const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const supabase = require("../config/supabase");

const router = express.Router();

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  try {
    const { name, email, phone, password, company_name } = req.body;
    console.log("Signup request:", req.body);
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Check existing
    const { data: existing } = await supabase
      .from("brokers")
      .select("id")
      .eq("email", email)
      .single();

    if (existing) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const { data: broker, error } = await supabase
      .from("brokers")
      .insert({
        name,
        email,
        phone,
        password_hash,
        company_name: company_name || "",
      })
      .select()
      .single();

    if (error) throw error;

    const token = jwt.sign(
      { id: broker.id, email: broker.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({
      token,
      broker: {
        id: broker.id,
        name: broker.name,
        email: broker.email,
        company_name: broker.company_name,
      },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Signup failed" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data: broker, error } = await supabase
      .from("brokers")
      .select("*")
      .eq("email", email)
      .single();

    if (error || !broker) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, broker.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: broker.id, email: broker.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({
      token,
      broker: {
        id: broker.id,
        name: broker.name,
        email: broker.email,
        company_name: broker.company_name,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// GET /api/auth/me
router.get("/me", require("../middleware/auth"), async (req, res) => {
  try {
    const { data: broker, error } = await supabase
      .from("brokers")
      .select("id, name, email, company_name, phone, created_at")
      .eq("id", req.brokerId)
      .single();

    if (error) throw error;
    res.json({ broker });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

module.exports = router;

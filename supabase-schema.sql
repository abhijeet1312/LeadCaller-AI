-- ============================================
-- LeadCaller AI - Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- 1. Brokers (users)
CREATE TABLE brokers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  company_name TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Listings (properties)
CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broker_id UUID REFERENCES brokers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  property_type TEXT NOT NULL CHECK (property_type IN ('1BHK', '2BHK', '3BHK', '4BHK', 'Villa', 'Plot', 'Commercial', 'Penthouse')),
  location TEXT NOT NULL,
  city TEXT NOT NULL,
  price BIGINT NOT NULL,
  area_sqft INTEGER,
  amenities TEXT[] DEFAULT '{}',
  description TEXT DEFAULT '',
  is_active BOOLEAN DEFAULT true,
  qualification_questions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Leads
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broker_id UUID REFERENCES brokers(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  source TEXT DEFAULT 'manual' CHECK (source IN ('99acres', 'magicbricks', 'housing', 'manual', 'website', 'referral')),
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'calling', 'hot', 'warm', 'cold', 'converted', 'lost')),
  budget_min BIGINT,
  budget_max BIGINT,
  preferred_location TEXT,
  timeline TEXT,
  loan_status TEXT CHECK (loan_status IN ('approved', 'in_process', 'not_applied', 'not_needed', NULL)),
  qualification_score INTEGER DEFAULT 0 CHECK (qualification_score >= 0 AND qualification_score <= 100),
  notes TEXT DEFAULT '',
  follow_up_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Calls
CREATE TABLE calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  broker_id UUID REFERENCES brokers(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  bolna_call_id TEXT,
  call_type TEXT DEFAULT 'qualification' CHECK (call_type IN ('qualification', 'follow_up', 'requalification')),
  status TEXT DEFAULT 'initiated' CHECK (status IN ('initiated', 'ringing', 'in_progress', 'completed', 'failed', 'no_answer')),
  duration_seconds INTEGER DEFAULT 0,
  transcript TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  qualification_answers JSONB DEFAULT '{}',
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', NULL)),
  flagged_moments JSONB DEFAULT '[]',
  recording_url TEXT,
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- 5. Agent Configs (per listing)
CREATE TABLE agent_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broker_id UUID REFERENCES brokers(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  agent_name TEXT DEFAULT 'Priya',
  agent_tone TEXT DEFAULT 'professional' CHECK (agent_tone IN ('professional', 'friendly', 'casual')),
  language TEXT DEFAULT 'english' CHECK (language IN ('english', 'hindi', 'hinglish')),
  working_hours_start TIME DEFAULT '09:00',
  working_hours_end TIME DEFAULT '21:00',
  max_call_duration_seconds INTEGER DEFAULT 180,
  follow_up_days INTEGER DEFAULT 3,
  custom_questions JSONB DEFAULT '[]',
  custom_intro TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(broker_id, listing_id)
);

-- 6. Analytics events
CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broker_id UUID REFERENCES brokers(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_leads_broker ON leads(broker_id);
CREATE INDEX idx_leads_status ON leads(status);
CREATE INDEX idx_leads_listing ON leads(listing_id);
CREATE INDEX idx_calls_lead ON calls(lead_id);
CREATE INDEX idx_calls_broker ON calls(broker_id);
CREATE INDEX idx_listings_broker ON listings(broker_id);
CREATE INDEX idx_analytics_broker ON analytics_events(broker_id);
CREATE INDEX idx_leads_created ON leads(created_at DESC);
CREATE INDEX idx_calls_started ON calls(started_at DESC);

-- Enable Row Level Security
ALTER TABLE brokers ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

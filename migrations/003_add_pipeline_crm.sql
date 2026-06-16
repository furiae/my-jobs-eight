-- Pipeline CRM: unify all job-search channels (posted applications + warm
-- contacts + freelance/outreach) into one tracked contacts table.
--
-- NOTE: This migration has NOT been applied. Apply it against the Neon
-- database before using the /pipeline UI and /api/contacts endpoints.

CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  company VARCHAR(255),
  role VARCHAR(255),
  -- channel: warm | recruiter | direct | freelance | posted
  channel VARCHAR(50) NOT NULL DEFAULT 'posted',
  -- status: to_contact | contacted | replied | interviewing | offer | closed
  status VARCHAR(50) NOT NULL DEFAULT 'to_contact',
  -- relevance / warmth score (e.g. 0-5)
  relevance INTEGER,
  source VARCHAR(255),
  email VARCHAR(255),
  linkedin_url VARCHAR(500),
  notes TEXT,
  next_action TEXT,
  next_action_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for common queries (filter by status/channel, sort by next action)
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_contacts_channel ON contacts(channel);
CREATE INDEX IF NOT EXISTS idx_contacts_next_action_date ON contacts(next_action_date);

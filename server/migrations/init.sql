-- Badminton Tournament Management System
-- PostgreSQL Migration Script

-- Drop existing tables in dependency order
DROP TABLE IF EXISTS group_standings CASCADE;
DROP TABLE IF EXISTS matches CASCADE;
DROP TABLE IF EXISTS players CASCADE;
DROP TABLE IF EXISTS teams CASCADE;
DROP TABLE IF EXISTS tournaments CASCADE;

-- Enum types
DO $$ BEGIN
  CREATE TYPE tournament_format AS ENUM ('group_knockout', 'knockout');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE knockout_stage AS ENUM ('super16', 'quarter', 'semi', 'final');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tournament_status AS ENUM ('setup', 'group_stage', 'knockout', 'complete');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE match_round AS ENUM ('group', 'r16', 'quarter', 'semi', 'final');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE match_status AS ENUM ('scheduled', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tournaments table
CREATE TABLE tournaments (
  id SERIAL PRIMARY KEY,
  code VARCHAR(8) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  format tournament_format NOT NULL DEFAULT 'group_knockout',
  knockout_stage knockout_stage NOT NULL DEFAULT 'quarter',
  num_teams INTEGER NOT NULL,
  num_groups INTEGER,
  teams_per_group INTEGER,
  teams_advancing_per_group INTEGER,
  status tournament_status NOT NULL DEFAULT 'setup',
  current_round match_round,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Teams table
CREATE TABLE teams (
  id SERIAL PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  group_name VARCHAR(10),
  seed INTEGER
);

-- Players table
CREATE TABLE players (
  id SERIAL PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL
);

-- Matches table
CREATE TABLE matches (
  id SERIAL PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round match_round NOT NULL,
  round_number INTEGER,
  group_name VARCHAR(10),
  team1_id INTEGER REFERENCES teams(id),
  team2_id INTEGER REFERENCES teams(id),
  team1_score INTEGER NOT NULL DEFAULT 0,
  team2_score INTEGER NOT NULL DEFAULT 0,
  winner_id INTEGER REFERENCES teams(id),
  status match_status NOT NULL DEFAULT 'scheduled',
  match_order INTEGER NOT NULL DEFAULT 0
);

-- Group standings table
CREATE TABLE group_standings (
  id SERIAL PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  group_name VARCHAR(10) NOT NULL,
  played INTEGER DEFAULT 0,
  won INTEGER DEFAULT 0,
  lost INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  points_for BIGINT NOT NULL DEFAULT 0,
  points_against BIGINT NOT NULL DEFAULT 0,
  UNIQUE(tournament_id, team_id)
);

-- Indexes for performance
CREATE INDEX idx_tournaments_code ON tournaments(code);
CREATE INDEX idx_teams_tournament ON teams(tournament_id);
CREATE INDEX idx_matches_tournament ON matches(tournament_id);
CREATE INDEX idx_matches_round ON matches(tournament_id, round);
CREATE INDEX idx_standings_tournament ON group_standings(tournament_id);
CREATE INDEX idx_standings_group ON group_standings(tournament_id, group_name);

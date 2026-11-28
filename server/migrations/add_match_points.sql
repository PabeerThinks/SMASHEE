ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS team1_score INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS team2_score INTEGER NOT NULL DEFAULT 0;

ALTER TABLE group_standings
  ADD COLUMN IF NOT EXISTS points_for BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS points_against BIGINT NOT NULL DEFAULT 0;

ALTER TABLE group_standings
  ALTER COLUMN points_for TYPE BIGINT,
  ALTER COLUMN points_against TYPE BIGINT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'matches'
      AND column_name = 'sets_data'
  ) THEN
    UPDATE matches AS m
    SET
      team1_score = COALESCE((
        SELECT SUM((score.value ->> 't1')::INTEGER)
        FROM jsonb_array_elements(COALESCE(m.sets_data, '[]'::JSONB)) AS score(value)
      ), 0),
      team2_score = COALESCE((
        SELECT SUM((score.value ->> 't2')::INTEGER)
        FROM jsonb_array_elements(COALESCE(m.sets_data, '[]'::JSONB)) AS score(value)
      ), 0)
    WHERE m.status = 'completed'
      AND COALESCE(m.sets_data, '[]'::JSONB) <> '[]'::JSONB;
  END IF;
END $$;

UPDATE group_standings AS gs
SET
  points_for = COALESCE((
    SELECT SUM(CASE WHEN m.team1_id = gs.team_id THEN m.team1_score ELSE m.team2_score END)
    FROM matches AS m
    WHERE m.round = 'group'
      AND m.status = 'completed'
      AND (m.team1_id = gs.team_id OR m.team2_id = gs.team_id)
  ), 0),
  points_against = COALESCE((
    SELECT SUM(CASE WHEN m.team1_id = gs.team_id THEN m.team2_score ELSE m.team1_score END)
    FROM matches AS m
    WHERE m.round = 'group'
      AND m.status = 'completed'
      AND (m.team1_id = gs.team_id OR m.team2_id = gs.team_id)
  ), 0);

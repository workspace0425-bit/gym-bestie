-- ── Users ──────────────────────────────────────────────────────────────────────
CREATE TABLE users (
  id                    uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  auth_id               uuid        UNIQUE,
  name                  text        NOT NULL,
  age                   integer,
  current_weight        numeric,
  goal_weight           numeric,
  fitness_goal          text,
  workout_days_per_week integer,
  selected_days         text[],
  created_at            timestamptz DEFAULT now()
);

-- ── Workout logs ───────────────────────────────────────────────────────────────
CREATE TABLE workout_logs (
  id           uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date     date        NOT NULL,
  day_name     text        NOT NULL,
  workout_type text,
  completed    boolean     DEFAULT false,
  created_at   timestamptz DEFAULT now()
);

CREATE INDEX idx_workout_logs_user_id  ON workout_logs(user_id);
CREATE INDEX idx_workout_logs_log_date ON workout_logs(log_date);

-- ── Exercise logs ──────────────────────────────────────────────────────────────
CREATE TABLE exercise_logs (
  id             uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        uuid        NOT NULL REFERENCES users(id)         ON DELETE CASCADE,
  workout_log_id uuid        NOT NULL REFERENCES workout_logs(id)  ON DELETE CASCADE,
  exercise_name  text        NOT NULL,
  muscle_target  text,
  checked        boolean     DEFAULT false,
  log_date       date        NOT NULL,
  created_at     timestamptz DEFAULT now()
);

CREATE INDEX idx_exercise_logs_user_id        ON exercise_logs(user_id);
CREATE INDEX idx_exercise_logs_workout_log_id ON exercise_logs(workout_log_id);

-- ── RLS off for now ────────────────────────────────────────────────────────────
ALTER TABLE users         DISABLE ROW LEVEL SECURITY;
ALTER TABLE workout_logs  DISABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_logs DISABLE ROW LEVEL SECURITY;

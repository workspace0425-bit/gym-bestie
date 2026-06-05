import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://rkgxobtjvhjaludryidi.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJrZ3hvYnRqdmhqYWx1ZHJ5aWRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2NTMxMzUsImV4cCI6MjA5NjIyOTEzNX0.dicoUoZAS_ccM5Xet9Sun43plS6qBPx59z7USOBZ7Bk'
);

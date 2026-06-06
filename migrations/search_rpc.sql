create or replace function search_screenshots(
  query_embedding vector(768),
  target_user_id uuid,
  match_count int default 10
)
returns table (
  id uuid, asset_id text, thumbnail_url text, title text,
  description text, type text, tags text[], detected_date date,
  plan_id uuid, created_at timestamptz, similarity float
)
language sql as $$
  select id, asset_id, thumbnail_url, title, description, type,
    tags, detected_date, plan_id, created_at,
    1 - (embedding <=> query_embedding) as similarity
  from screenshots
  where user_id = target_user_id and embedding is not null
  order by embedding <=> query_embedding
  limit match_count;
$$;

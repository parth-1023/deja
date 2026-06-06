create or replace function find_similar_screenshots(
  query_embedding vector(768),
  target_user_id uuid,
  threshold float,
  exclude_id uuid
)
returns table (id uuid, title text, plan_id uuid, similarity float)
language sql as $$
  select id, title, plan_id,
    1 - (embedding <=> query_embedding) as similarity
  from screenshots
  where user_id = target_user_id
    and id != exclude_id
    and embedding is not null
    and 1 - (embedding <=> query_embedding) > threshold
  order by similarity desc
  limit 10;
$$;

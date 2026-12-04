ALTER TABLE public.pickups ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;

CREATE OR REPLACE FUNCTION public.cancel_latest_pickup(p_token text, p_pickup_id text)
RETURNS TABLE (id uuid, token text, customer_name text, email text, balance integer)
LANGUAGE plpgsql AS $$
DECLARE
  v_card_id uuid;
  v_latest_id bigint;
  v_amount integer;
BEGIN
  SELECT c.id INTO v_card_id FROM public.cards c WHERE c.token = p_token FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT p.id, p.amount INTO v_latest_id, v_amount
  FROM public.pickups p
  WHERE p.card_id = v_card_id AND p.cancelled_at IS NULL
  ORDER BY p.id DESC LIMIT 1;

  IF v_latest_id IS NULL OR v_latest_id::text <> p_pickup_id THEN
    RETURN;
  END IF;

  UPDATE public.pickups p SET cancelled_at = now() WHERE p.id = v_latest_id;
  RETURN QUERY
    UPDATE public.cards c SET balance = c.balance + v_amount
    WHERE c.id = v_card_id
    RETURNING c.id, c.token, c.customer_name, c.email, c.balance;
END;
$$;

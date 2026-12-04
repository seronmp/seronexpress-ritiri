CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,
  customer_name text,
  email text,
  balance int NOT NULL DEFAULT 20 CHECK (balance >= 0),
  magento_order_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pickups (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  card_id uuid NOT NULL REFERENCES public.cards(id) ON DELETE CASCADE,
  amount int NOT NULL CHECK (amount IN (1,2,3)),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,
  customer_name text,
  customer_address text,
  customer_phone text,
  consent_accepted boolean,
  privacy_policy_url text,
  privacy_policy_version text,
  consent_language text,
  signature_method text,
  signature_data text,
  consented_at timestamptz,
  created_by_staff_id uuid REFERENCES public.staff(id),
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
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
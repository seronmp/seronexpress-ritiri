import { test } from 'node:test';
import { neon } from '@neondatabase/serverless';
import { requiredEnv } from '../lib/env.js';

test('cancellation restores only the latest active pickup and retains its audit record', {
  skip: process.env.NEON_INTEGRATION_TEST !== '1',
}, async () => {
  const sql = neon(requiredEnv('DATABASE_URL'));
  await sql.query(`
    DO $test$
    DECLARE
      card_id uuid;
      card_token text := 'test_' || replace(gen_random_uuid()::text, '-', '');
      first_id bigint;
      last_id bigint;
      new_balance integer;
      affected integer;
    BEGIN
      BEGIN
        INSERT INTO public.cards (token, balance) VALUES (card_token, 17) RETURNING id INTO card_id;
        INSERT INTO public.pickups (card_id, amount) VALUES (card_id, 1) RETURNING id INTO first_id;
        INSERT INTO public.pickups (card_id, amount) VALUES (card_id, 2) RETURNING id INTO last_id;

        SELECT count(*) INTO affected FROM public.cancel_latest_pickup(card_token, first_id::text);
        IF affected <> 0 THEN RAISE EXCEPTION 'older pickup was cancelled'; END IF;
        SELECT balance INTO new_balance FROM public.cancel_latest_pickup(card_token, last_id::text);
        IF new_balance <> 19 THEN RAISE EXCEPTION 'wrong restored balance'; END IF;
        IF NOT EXISTS (SELECT 1 FROM public.pickups WHERE id = last_id AND cancelled_at IS NOT NULL AND amount = 2)
          THEN RAISE EXCEPTION 'audit record missing'; END IF;
        SELECT count(*) INTO affected FROM public.cancel_latest_pickup(card_token, last_id::text);
        IF affected <> 0 THEN RAISE EXCEPTION 'pickup cancelled twice'; END IF;
        SELECT balance INTO new_balance FROM public.cancel_latest_pickup(card_token, first_id::text);
        IF new_balance <> 20 THEN RAISE EXCEPTION 'previous pickup could not be cancelled'; END IF;

        RAISE EXCEPTION 'rollback test data';
      EXCEPTION WHEN raise_exception THEN
        IF SQLERRM <> 'rollback test data' THEN RAISE; END IF;
      END;
    END;
    $test$`);
});

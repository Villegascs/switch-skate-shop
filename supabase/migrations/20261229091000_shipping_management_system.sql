-- ============================================================
-- Switch Skate Shop (Bilbao) - Complete Non-Destructive Shipping System
-- Migration: 20261229091000_shipping_management_system
-- ============================================================

-- 1. Shipping Zones Table
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id text PRIMARY KEY,
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  country_codes text[] NOT NULL DEFAULT ARRAY['ES']::text[],
  postal_prefixes text[] NOT NULL DEFAULT ARRAY[]::text[],
  enabled boolean NOT NULL DEFAULT false,
  blocked_message text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Shipping Methods Table
CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id text PRIMARY KEY,
  zone_id text REFERENCES public.shipping_zones(id) ON DELETE CASCADE,
  code text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('pickup', 'home_delivery')),
  provider_code text NOT NULL DEFAULT 'manual' CHECK (provider_code IN ('manual', 'sendcloud', 'correos_express', 'seur', 'mrw', 'gls')),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  store_address text NOT NULL DEFAULT '',
  price_cents integer NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  free_shipping_threshold_cents integer CHECK (free_shipping_threshold_cents IS NULL OR free_shipping_threshold_cents >= 0),
  bulky_surcharge_cents integer NOT NULL DEFAULT 0 CHECK (bulky_surcharge_cents >= 0),
  allow_bulky boolean NOT NULL DEFAULT true,
  estimated_days_label text NOT NULL DEFAULT '2-5 días laborables',
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shipping_methods_zone_id ON public.shipping_methods (zone_id);

-- 3. Seed Initial Zones (Bilbao / Peninsula active; Baleares, Canarias, Ceuta, Melilla & International disabled)
INSERT INTO public.shipping_zones (id, code, name, country_codes, postal_prefixes, enabled, blocked_message, sort_order)
VALUES
  (
    'zone-es-peninsula',
    'es_peninsula',
    'España peninsular',
    ARRAY['ES'],
    ARRAY['01','02','03','04','05','06','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','25','26','27','28','29','30','31','32','33','34','36','37','39','40','41','42','43','44','45','46','47','48','49','50'],
    true,
    'Los envíos a España peninsular están temporalmente deshabilitados.',
    1
  ),
  (
    'zone-es-baleares',
    'es_baleares',
    'Islas Baleares',
    ARRAY['ES'],
    ARRAY['07'],
    false,
    'Actualmente no realizamos envíos a Islas Baleares. Puedes elegir Recogida en tienda (Bilbao) o contactarnos.',
    2
  ),
  (
    'zone-es-canarias',
    'es_canarias',
    'Islas Canarias',
    ARRAY['ES'],
    ARRAY['35','38'],
    false,
    'Actualmente no realizamos envíos a Islas Canarias. Puedes elegir Recogida en tienda (Bilbao) o contactarnos.',
    3
  ),
  (
    'zone-es-ceuta',
    'es_ceuta',
    'Ceuta',
    ARRAY['ES'],
    ARRAY['51'],
    false,
    'Actualmente no realizamos envíos a Ceuta.',
    4
  ),
  (
    'zone-es-melilla',
    'es_melilla',
    'Melilla',
    ARRAY['ES'],
    ARRAY['52'],
    false,
    'Actualmente no realizamos envíos a Melilla.',
    5
  ),
  (
    'zone-international',
    'international',
    'Envíos internacionales',
    ARRAY['*'],
    ARRAY['*'],
    false,
    'Actualmente no realizamos envíos internacionales fuera de España peninsular.',
    6
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Seed Initial Shipping Methods (Editable from Admin)
INSERT INTO public.shipping_methods (
  id, zone_id, code, type, provider_code, name, description, store_address,
  price_cents, free_shipping_threshold_cents, bulky_surcharge_cents, allow_bulky,
  estimated_days_label, enabled, sort_order
)
VALUES
  (
    'method-pickup-bilbao',
    NULL,
    'pickup_bilbao',
    'pickup',
    'manual',
    'Recogida en tienda (Bilbao)',
    'Recoge tu pedido gratis directamente en nuestra tienda de Bilbao.',
    'Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao, Bizkaia (Lun-Sáb 10:30 - 20:30)',
    0,
    NULL,
    0,
    true,
    'Listo para recoger en 24h laborables',
    true,
    1
  ),
  (
    'method-es-peninsula-standard',
    'zone-es-peninsula',
    'peninsula_standard',
    'home_delivery',
    'manual',
    'Envío a España peninsular',
    'Entrega a domicilio en España peninsular. Gratis en pedidos desde 50,00 € (después de descuentos).',
    '',
    590,
    5000,
    0,
    true,
    '2-5 días laborables',
    true,
    2
  ),
  (
    'method-es-baleares-standard',
    'zone-es-baleares',
    'baleares_standard',
    'home_delivery',
    'manual',
    'Envío a Islas Baleares',
    'Tarifa marítima/aérea para Islas Baleares (deshabilitada inicialmente).',
    '',
    1290,
    9000,
    450,
    true,
    '3-6 días laborables',
    false,
    3
  ),
  (
    'method-es-canarias-standard',
    'zone-es-canarias',
    'canarias_standard',
    'home_delivery',
    'manual',
    'Envío a Islas Canarias',
    'Tarifa especial Canarias con despacho aduanero (deshabilitada inicialmente).',
    '',
    1990,
    NULL,
    600,
    false,
    '5-8 días laborables',
    false,
    4
  ),
  (
    'method-es-ceuta-standard',
    'zone-es-ceuta',
    'ceuta_standard',
    'home_delivery',
    'manual',
    'Envío a Ceuta',
    'Tarifa Ceuta (deshabilitada inicialmente).',
    '',
    1690,
    NULL,
    500,
    false,
    '4-7 días laborables',
    false,
    5
  ),
  (
    'method-es-melilla-standard',
    'zone-es-melilla',
    'melilla_standard',
    'home_delivery',
    'manual',
    'Envío a Melilla',
    'Tarifa Melilla (deshabilitada inicialmente).',
    '',
    1690,
    NULL,
    500,
    false,
    '4-7 días laborables',
    false,
    6
  ),
  (
    'method-international-eu',
    'zone-international',
    'international_eu',
    'home_delivery',
    'manual',
    'Envío Internacional Europa',
    'Tarifa internacional configurable (deshabilitada inicialmente).',
    '',
    1890,
    15000,
    800,
    false,
    '5-9 días laborables',
    false,
    7
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Non-destructive bulky product columns on public.products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_bulky boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS bulky_surcharge_cents integer NOT NULL DEFAULT 0 CHECK (bulky_surcharge_cents >= 0),
  ADD COLUMN IF NOT EXISTS shipping_restricted boolean NOT NULL DEFAULT false;

-- 6. Non-destructive shipping snapshot, status & tracking columns on public.orders
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_fulfillment_method_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_fulfillment_method_check
  CHECK (fulfillment_method = ANY (ARRAY['pickup'::text, 'home_shipping'::text, 'delivery'::text, 'national_shipping'::text]));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_status text NOT NULL DEFAULT 'pending_preparation'
    CHECK (shipping_status IN ('pending_preparation', 'preparing', 'shipped', 'delivered', 'ready_for_pickup', 'picked_up', 'cancelled')),
  ADD COLUMN IF NOT EXISTS shipping_zone_code text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_zone_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_method_id text,
  ADD COLUMN IF NOT EXISTS shipping_method_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_provider_code text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS shipping_estimated_days text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS subtotal_cents integer NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  ADD COLUMN IF NOT EXISTS discount_cents integer NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  ADD COLUMN IF NOT EXISTS shipping_base_cents integer NOT NULL DEFAULT 0 CHECK (shipping_base_cents >= 0),
  ADD COLUMN IF NOT EXISTS shipping_bulky_surcharge_cents integer NOT NULL DEFAULT 0 CHECK (shipping_bulky_surcharge_cents >= 0),
  ADD COLUMN IF NOT EXISTS shipping_cost_cents integer NOT NULL DEFAULT 0 CHECK (shipping_cost_cents >= 0),
  ADD COLUMN IF NOT EXISTS total_cents integer NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  ADD COLUMN IF NOT EXISTS carrier_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tracking_number text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tracking_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipped_at timestamptz,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- 7. Grants & Row-Level Security for shipping_zones & shipping_methods
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.shipping_zones, public.shipping_methods TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shipping_zones, public.shipping_methods TO authenticated;

DROP POLICY IF EXISTS shipping_zones_public_read ON public.shipping_zones;
CREATE POLICY shipping_zones_public_read
  ON public.shipping_zones
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS shipping_zones_admin_insert ON public.shipping_zones;
CREATE POLICY shipping_zones_admin_insert
  ON public.shipping_zones
  FOR INSERT
  TO authenticated
  WITH CHECK ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

DROP POLICY IF EXISTS shipping_zones_admin_update ON public.shipping_zones;
CREATE POLICY shipping_zones_admin_update
  ON public.shipping_zones
  FOR UPDATE
  TO authenticated
  USING ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
  WITH CHECK ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

DROP POLICY IF EXISTS shipping_zones_admin_delete ON public.shipping_zones;
CREATE POLICY shipping_zones_admin_delete
  ON public.shipping_zones
  FOR DELETE
  TO authenticated
  USING ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

DROP POLICY IF EXISTS shipping_methods_public_read ON public.shipping_methods;
CREATE POLICY shipping_methods_public_read
  ON public.shipping_methods
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS shipping_methods_admin_insert ON public.shipping_methods;
CREATE POLICY shipping_methods_admin_insert
  ON public.shipping_methods
  FOR INSERT
  TO authenticated
  WITH CHECK ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

DROP POLICY IF EXISTS shipping_methods_admin_update ON public.shipping_methods;
CREATE POLICY shipping_methods_admin_update
  ON public.shipping_methods
  FOR UPDATE
  TO authenticated
  USING ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
  WITH CHECK ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

DROP POLICY IF EXISTS shipping_methods_admin_delete ON public.shipping_methods;
CREATE POLICY shipping_methods_admin_delete
  ON public.shipping_methods
  FOR DELETE
  TO authenticated
  USING ((((SELECT auth.jwt()) -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

-- 8. Enable Realtime publication on shipping tables
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'shipping_zones'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.shipping_zones;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'shipping_methods'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.shipping_methods;
  END IF;
END $$;

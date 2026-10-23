-- Bworld reads these tables only through its server-side Prisma connection.
-- No Supabase Data API role should read or mutate catalogue, order, or admin data.
ALTER TABLE public."Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."OrderFulfillmentEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AdminUser" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AdminSession" ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public."Order" FROM anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE public."OrderFulfillmentEvent" FROM anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE public."Product" FROM anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE public."ProductImage" FROM anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE public."AdminUser" FROM anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE public."AdminSession" FROM anon, authenticated, service_role;
ALTER TABLE public."AdminLoginRateLimit" ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public."AdminLoginRateLimit" FROM anon, authenticated, service_role;
ALTER TABLE public."CustomerAuthRateLimit" ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public."CustomerAuthRateLimit" FROM anon, authenticated, service_role;

-- The app creates public-schema objects as postgres. Keep future objects closed
-- to Supabase Data API roles unless a reviewed migration explicitly grants access.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL PRIVILEGES ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL PRIVILEGES ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role, PUBLIC;

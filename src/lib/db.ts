import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";

type PreviewCloudflareEnv = CloudflareEnv & {
  HYPERDRIVE: { connectionString: string };
};

export const getDb = cache(() => {
  const { env } = getCloudflareContext();
  // Local Next.js development should use the developer's configured database
  // instead of Wrangler's placeholder 127.0.0.1 Hyperdrive connection.
  // Deployed Workers always use Hyperdrive and never read a client env file.
  const localConnectionString =
    process.env.NODE_ENV === "development" ? process.env.DATABASE_URL : undefined;
  const connectionString =
    localConnectionString || (env as PreviewCloudflareEnv).HYPERDRIVE.connectionString;
  const adapter = new PrismaPg({ connectionString, maxUses: 1 });
  return new PrismaClient({ adapter });
});

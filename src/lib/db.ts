import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";

type PreviewCloudflareEnv = CloudflareEnv & {
  HYPERDRIVE: { connectionString: string };
};

export const getDb = cache(() => {
  const { env } = getCloudflareContext();
  const connectionString = (env as PreviewCloudflareEnv).HYPERDRIVE.connectionString;
  const adapter = new PrismaPg({ connectionString, maxUses: 1 });
  return new PrismaClient({ adapter });
});

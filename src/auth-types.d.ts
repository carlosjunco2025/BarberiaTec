import type { Role } from "@prisma/client";
import type { DefaultSession } from "next-auth";

interface ShopIdentity {
  deviceId?: string;
  role?: Role;
  barbershopId?: string | null;
}

declare module "next-auth" {
  interface User {
    credentialVersion?: string;
    deviceId?: string;
    role?: Role;
    barbershopId?: string | null;
  }
  interface Session {
    user: DefaultSession["user"] & ShopIdentity & { id: string };
  }
}

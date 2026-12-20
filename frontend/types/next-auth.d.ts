import "next-auth";
import "next-auth/jwt";

export type KoraRole = "STUDENT" | "TEACHER" | null;

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string | null;
      role: KoraRole;
    };
    accessToken?: string;
  }

  interface User {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    role: KoraRole;
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    name?: string;
    email?: string;
    image?: string | null;
    role?: KoraRole;
    accessToken?: string;
  }
}

import { getAuth } from "@/lib/auth/server";
import { ApiError } from "@/lib/server/api";
import { getSql } from "@/lib/server/db";

export async function requireProfile() {
  const { data: session, error } = await getAuth().getSession();
  if (error || !session?.user) throw new ApiError(401, "Iniciá sesión para continuar.");
  const user = session.user;
  const sql = getSql();
  // The verified auth ID is mapped to the application's UUID; never trust a
  // profile ID supplied by the browser. Repeated requests keep the same profile.
  const [profile] = await sql`
    insert into public.perfiles (auth_user_id, nombre_completo, avatar_url)
    values (${user.id}, ${user.name || null}, ${user.image || null})
    on conflict (auth_user_id) do update
      set auth_user_id = excluded.auth_user_id
    returning id, nombre_completo, avatar_url, created_at, updated_at
  `;
  return profile as {
    id: string;
    nombre_completo: string | null;
    avatar_url: string | null;
    created_at: string;
    updated_at: string;
  };
}

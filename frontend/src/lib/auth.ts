
import { supabase } from "../lib/superbase";




export async function getAccessToken(): Promise<string> {

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  if (!session?.access_token) {
    throw new Error("Authentication required.");
  }

  return session.access_token;

}


export async function getAuthHeaders(): Promise<
  Record<string, string>
> {

  const token = await getAccessToken();

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

}
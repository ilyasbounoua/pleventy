"use server";

import { cookies } from "next/headers";

export async function saveTheme(theme: "light" | "dark") {
  (await cookies()).set("theme", theme === "dark" ? "dark" : "light", {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

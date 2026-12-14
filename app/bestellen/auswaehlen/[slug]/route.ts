import { NextResponse } from "next/server";
import { z } from "zod";

import { getActiveLocations } from "@/lib/data/locations";
import { LOCATION_COOKIE } from "@/lib/location-cookie";

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const parsed = slugSchema.safeParse((await params).slug);
  const origin = new URL(request.url).origin;
  if (!parsed.success)
    return NextResponse.redirect(new URL("/bestellen", origin));

  const locations = await getActiveLocations();
  const location = locations.find((entry) => entry.slug === parsed.data);
  if (!location) return NextResponse.redirect(new URL("/bestellen", origin));

  const response = NextResponse.redirect(
    new URL(`/bestellen/${location.slug}`, origin),
  );
  response.cookies.set(LOCATION_COOKIE, location.slug, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

import { createHash, timingSafeEqual } from "node:crypto";

function parseReading(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || value.trim() === "") return NaN;
  return Number(value);
}

function digest(value) {
  return createHash("sha256").update(value).digest();
}

export default async function location(request) {
  const githubPagesOrigin = "https://spandankhurpe9-design.github.io";
  const origin = request.headers.get("Origin");
  const fromGitHubPages = origin === githubPagesOrigin;
  const headers = {
    "Cache-Control": "private, no-store",
    Vary: "Origin"
  };
  if (fromGitHubPages) headers["Access-Control-Allow-Origin"] = githubPagesOrigin;

  function locationResponse(body, status = 200, extraHeaders = {}) {
    return Response.json(body, { status, headers: { ...headers, ...extraHeaders } });
  }

  if (request.method === "OPTIONS") {
    if (!fromGitHubPages || request.headers.get("Access-Control-Request-Method") !== "GET") {
      return locationResponse({ error: "This cross-origin request is unavailable." }, 403);
    }
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Headers": "Authorization"
      }
    });
  }

  if (request.method !== "GET") {
    return locationResponse({ error: "Use GET to load the watch location." }, 405, {
      Allow: "GET"
    });
  }

  const viewerPassphrase = Netlify.env.get("GPS_VIEWER_PASSPHRASE")?.trim();
  if (!viewerPassphrase || viewerPassphrase.length < 24) {
    return locationResponse({ error: "GPS viewer access has not been configured in Netlify." }, 503);
  }

  const authorization = request.headers.get("Authorization") || "";
  const expected = `Basic ${Buffer.from(`watch:${viewerPassphrase}`).toString("base64")}`;
  if (!timingSafeEqual(digest(authorization), digest(expected))) {
    return locationResponse({ error: "Enter the viewer passphrase to see the watch location." }, 401);
  }

  const channelId = Netlify.env.get("THINGSPEAK_CHANNEL_ID")?.trim();
  const readKey = Netlify.env.get("THINGSPEAK_READ_API_KEY")?.trim();
  if (!channelId || !/^\d+$/.test(channelId) || !readKey) {
    return locationResponse({
      error: "GPS service setup is incomplete. Check the ThingSpeak settings in Netlify."
    }, 503);
  }

  const url = new URL(`https://api.thingspeak.com/channels/${channelId}/feeds.json`);
  url.searchParams.set("results", "1");
  url.searchParams.set("api_key", readKey);

  let data;
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(8000)
    });

    if ([401, 403, 404].includes(response.status)) {
      return locationResponse({
        error: "ThingSpeak denied access. Check the channel ID and Read API Key in Netlify."
      }, 502);
    }
    if (!response.ok) {
      return locationResponse({
        error: "ThingSpeak is temporarily unavailable. Try refreshing in a moment."
      }, 502);
    }
    data = await response.json();
  } catch {
    return locationResponse({
      error: "Could not load the latest GPS reading from ThingSpeak. Try refreshing in a moment."
    }, 502);
  }

  if (!Array.isArray(data?.feeds)) {
    return locationResponse({ error: "ThingSpeak returned an unreadable GPS feed." }, 502);
  }

  const feed = data.feeds[0];
  if (!feed) {
    return locationResponse({
      error: "No GPS readings yet. Check that the watch is sending data."
    }, 404);
  }

  const latitude = parseReading(feed.field1);
  const longitude = parseReading(feed.field2);
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    return locationResponse({
      error: "The latest reading has no valid GPS position. Wait for the watch to get a GPS fix."
    }, 422);
  }

  const timestamp = typeof feed.created_at === "string" ? Date.parse(feed.created_at) : NaN;
  if (!Number.isFinite(timestamp)) {
    return locationResponse({ error: "The latest GPS reading has no valid update time." }, 422);
  }

  const satellites = parseReading(feed.field3);
  return locationResponse({
    latitude,
    longitude,
    satellites: Number.isSafeInteger(satellites) && satellites >= 0 ? satellites : null,
    updatedAt: new Date(timestamp).toISOString()
  });
}

# smartwatch-gps-
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Smartwatch GPS Tracker</title>
<style>
body {
  margin: 0;
  font-family: Arial, sans-serif;
  background: #eef3f8;
  color: #172b4d;
}
header {
  background: #10243a;
  color: white;
  padding: 22px 15px;
  text-align: center;
}
header p { color: #cbd5e1; }
main { max-width: 600px; margin: auto; padding: 16px; }
.card {
  background: white;
  border-radius: 16px;
  padding: 18px;
  margin-bottom: 16px;
  box-shadow: 0 3px 12px #0001;
}
.status { color: #b45309; font-weight: bold; }
.grid { display: flex; gap: 10px; }
.grid div {
  flex: 1;
  min-width: 0;
  background: #f1f5f9;
  padding: 12px;
  border-radius: 10px;
  overflow-wrap: anywhere;
}
.small { color: #64748b; font-size: 13px; }
button, .button {
  display: block;
  width: 100%;
  padding: 14px;
  margin-top: 12px;
  border: 0;
  border-radius: 10px;
  background: #1769e0;
  color: white;
  text-align: center;
  font-size: 16px;
  font-weight: bold;
  text-decoration: none;
  box-sizing: border-box;
}
button { background: #dbeafe; color: #174ea6; }
iframe { width: 100%; height: 280px; border: 0; }
</style>
</head>
<body>
<header>
  <h1>GPS Smartwatch</h1>
  <p>Smartwatch for Blind People</p>
</header>

<main>
<section class="card">
  <h2>Watch Location</h2>
  <p id="status" class="status">Waiting for GPS data...</p>
  <p class="small" id="updated">Not updated yet</p>

  <div class="grid">
    <div>
      <p class="small">Latitude</p>
      <strong id="lat">--</strong>
    </div>
    <div>
      <p class="small">Longitude</p>
      <strong id="lon">--</strong>
    </div>
  </div>

  <p>GPS satellites: <strong id="sats">--</strong></p>
  <a id="maps" class="button" href="https://maps.google.com/"
     target="_blank" rel="noopener">Open Google Maps</a>
  <button onclick="loadLocation()">Refresh Location</button>
</section>

<section class="card">
  <h2>Map</h2>
  <iframe id="map" title="Watch location map"
    src="about:blank" loading="lazy"></iframe>
  <p class="small">Map displays the latest reported GPS position.</p>
</section>
</main>

<script>
// Enter your ThingSpeak Channel ID below.
const CHANNEL_ID = "3629449";

async function loadLocation() {
  const status = document.getElementById("status");
  status.textContent = "Loading location...";

  try {
    const url =
      `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json?results=1`;

    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Channel could not be loaded");

    const data = await response.json();
    const feed = data.feeds && data.feeds[0];

    if (!feed || feed.field1 == null || feed.field2 == null) {
      throw new Error("No GPS data received yet");
    }

    const lat = Number(feed.field1);
    const lon = Number(feed.field2);

    if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      throw new Error("Invalid coordinates");
    }

    document.getElementById("lat").textContent = lat.toFixed(6);
    document.getElementById("lon").textContent = lon.toFixed(6);
    document.getElementById("sats").textContent = feed.field3 ?? "--";

    document.getElementById("maps").href =
      `https://www.google.com/maps?q=${lat},${lon}`;

    const d = 0.005;
    const bbox = [lon-d, lat-d, lon+d, lat+d].join("%2C");
    document.getElementById("map").src =
      `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;

    const time = new Date(feed.created_at);
    document.getElementById("updated").textContent =
      "Last update: " + time.toLocaleString();

    const age = (Date.now() - time.getTime()) / 1000;
    status.textContent = age > 90
      ? "Location may be outdated"
      : "GPS data received";
  } catch (error) {
    status.textContent = error.message;
  }
}

loadLocation();
setInterval(loadLocation, 20000);
</script>
</body>
</html>

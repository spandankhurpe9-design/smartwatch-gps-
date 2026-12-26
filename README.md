# GPS Smartwatch

The dashboard stays on [GitHub Pages](https://spandankhurpe9-design.github.io/smartwatch-gps-/). It fetches the latest GPS reading from the [production Netlify function](https://smartwatch-gps.netlify.app/.netlify/functions/location). The function reads `field1` for latitude, `field2` for longitude, `field3` for the optional satellite count, and `created_at` for the update time.

## Set up and deploy from Android

1. Open the Netlify preview on your phone and check the GPS dashboard.
2. Merge the changes into the repository’s `main` branch. Include `index.html`, `netlify.toml`, and `netlify/functions/location.js`. Netlify’s Git-linked production build publishes the repository root and bundles the function. GitHub Pages also deploys from `main`.
3. Wait for the new Netlify **Production** deploy to be published and for the GitHub Pages deployment to finish. To check Netlify’s deploy status, open Manage and search for 'deploys'. A ready Deploy Preview has its own URL. Use the [production Netlify site](https://smartwatch-gps.netlify.app/) and the production function URL below for the live checks.

The variables below are set for Deploy Previews and Production. If you need to change them, open Manage and search for 'environment variables'. Use the Functions scope if scope selection is available, and create a fresh deploy after saving.

| Variable | Value |
| --- | --- |
| `THINGSPEAK_CHANNEL_ID` | The ID of your private ThingSpeak channel |
| `THINGSPEAK_READ_API_KEY` | The channel’s Read API Key. Mark it as a secret. |
| `GPS_VIEWER_PASSPHRASE` | A separate password-manager-generated passphrase of at least 24 characters. Mark it as a secret. |

## Test access from Android

1. Open the [production function URL](https://smartwatch-gps.netlify.app/.netlify/functions/location) in an incognito tab. Expect a message asking for a viewer passphrase, with no coordinates in the response. This is an HTTP 401 response. If you get a 404, check that the Production deploy is published from the commit containing the function.
2. Open the GitHub Pages dashboard in that tab. Try an incorrect passphrase and tap **Refresh Location**. The page should deny access and leave the cards and map blank.
3. Enter the viewer passphrase and tap **Refresh Location**. When the watch has sent a valid fix, the coordinates, update time, and map appear. The satellite count appears when the feed includes it. Close the incognito tab when you’re done.

Share the viewer passphrase only with people allowed to see the wearer’s location. To revoke access, change `GPS_VIEWER_PASSPHRASE`, redeploy, and remove any older reachable deploys that still accept the old passphrase. The browser sends the passphrase over HTTPS and the page holds it in memory until it is reloaded or closed. The ThingSpeak Read API Key stays on Netlify. The existing map sends the location to OpenStreetMap when it displays a fix and to Google Maps when you open that link.

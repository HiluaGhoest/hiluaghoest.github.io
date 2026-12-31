# Publishing Knightwise on Google Play

Ready: `listing.md`, `feature-graphic.png` (1024×500), `screenshots/` (1080×1920), the privacy policy
(`mate/privacy.html`) and the 512×512 icon (`mate/icon-512.png`).

When the time comes:

1. Create a Play Console developer account (one-time US$25).
2. On https://www.pwabuilder.com enter `https://hiluaghoest.github.io/mate/`, choose Android, and use the
   package name `io.github.hiluaghoest.knightwise`. **Keep the signing key and its password safe and out of
   this repository**: updates to the Android package need it.
3. Upload the `.aab` to a closed test. Copy the SHA-256 fingerprint from Play Console (App signing) and the
   upload key's one into a copy of `assetlinks.template.json`, saved as `.well-known/assetlinks.json` at the
   repository root. Push, and check https://hiluaghoest.github.io/.well-known/assetlinks.json opens.
4. Run the closed test: at least 12 testers opted in for 14 days in a row (new personal accounts).
   Then apply for production.
5. Forms: data safety (no data collected or shared), content rating questionnaire, target audience.

Before testing on a phone: open the installed app once online, then try it in airplane mode.

Licences: several piece sets are non-commercial (see `mate/CREDITS.txt`). Remove them before ever charging
or showing ads. Check Play's current requirements before submitting, as they change.

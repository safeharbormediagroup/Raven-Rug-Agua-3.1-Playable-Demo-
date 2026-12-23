# Raven Rug Agua 3 — River City Marketplace (Guest Edition)
Development preview, December 23, 2026

This is a separate web-only draft based on the supplied validated Raven Rug game files. It does not replace the Android project or the Play Store build.

## Try on a Mac
Extract the ZIP into its own folder. Open a terminal in the extracted folder (the folder containing index.html), then run:

    python3 -m http.server 8011 --bind 127.0.0.1

Open http://127.0.0.1:8011 in a browser. Do not open index.html directly from Finder: the game loads JavaScript modules through HTTP.

## What's new
- Play as Guest, with no email, phone, sign-in, or backend reporting.
- River City Marketplace on the title screen and at the end of the adventure.
- 27 merchant concepts, with four aisles of food, farm, beauty, style, independent art, home and local services.
- Georgia Gercia Rugs character/shop credit and introduction before rider and rug selection. This is a concept presentation, not a claim of affiliation or endorsement.
- Optional city or ZIP text, favorite local place, personal item and a user-entered price estimate, stored only in the player's browser. Edit or remove wishlist goals at any time.
- Original game artwork, game score system, characters, soundtracks and three kingdoms preserved. The guest game saves under its own browser storage key.
- Normalized Spark round callback to avoid passing a click event as a character, added separated HUD positioning, and fixed an undefined encounter count in the final result template.
- No real purchase, inventory promise, merchant payment, wallet, crypto connection or automatic location detection. Guest wishlist price goals are not quote data or real balances.

## Privacy and deployment
All game assets and code in this ZIP are local. The old reporting configuration, reporting scripts and pre-fix source backup were removed from the web draft. The browser content-security policy disallows network connections from game scripts. Legal information links navigate to the original game owner's pages only if clicked. The hosting service may record ordinary access logs; local storage is not encryption, and browser data can be cleared by the user. No registration or analytics submissions are built into this edition.

The placeholder storefronts can be replaced with participating independent businesses later. Georgia Gercia Rugs is a concept of Art only and is not an approved commercial partnership unless approved.

This is a static draft suitable for a separate repository once it has been manually tested. Do not upload any other project files, private configurations or backups alongside it.

## Verification
All included JS syntax checks, relative module/import checks, guest route checks, and Node tests for the 27 profiles and stored wishlist normalization passed. The headless browser executable was missing in the build environment, so interactive browser rendering and Android Back navigation have not been verified. Test the Georgia entrance, character selection, new flight, Continue, final results, mobile layout and wishlist before publishing. No Play Store upload or GitHub publication was performed.

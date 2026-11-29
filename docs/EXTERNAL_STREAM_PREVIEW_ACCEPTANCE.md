# External Stream Preview Acceptance

Run these checks in a browser against an environment with the updated API and frontend. Use only public/test stream URLs; do not put signed URLs in screenshots or logs.

## Manual acceptance cases

1. Create or select approved `StreamUrl` media with a public, embeddable YouTube Live URL in `/live/{videoId}` form. Confirm the player appears inline in the Media preview and the native YouTube controls remain available.
2. Repeat with a valid YouTube `/watch?v={videoId}` URL. Confirm the iframe uses the privacy-enhanced YouTube embed and the page does not navigate automatically.
3. Use a direct `.m3u8` URL whose provider allows browser CORS for the manifest, segments, and related resources. Confirm playback is inline. Repeat with a test signed query string and verify it remains usable while no source URL is written to application logs.
4. Use a YouTube video with embedding disabled. Confirm the provider displays its unavailable/embed-disabled state and the **Open on YouTube** fallback works.
5. Test private, removed, and age-restricted YouTube videos. Confirm the app does not report playback as successful and the external fallback remains available where the input URL is valid.
6. Use a generic non-HLS website URL as a `StreamUrl`. Confirm the unsupported-preview message appears and **Open original source** opens safely in a new tab.
7. Select an uploaded MP4 (`SourceType=File`). Confirm the existing authenticated HLS player still works and external providers receive no MTC token.
8. Share approved external StreamUrl media with an eligible child facility. Confirm the receiving facility can preview it only through its authorized SharedMedia response and that it uses the same YouTube/HLS behavior.
9. Switch between two Media records while a YouTube iframe or HLS stream is visible, then close the preview. Confirm the previous iframe/player is no longer active and HLS resources are destroyed.

## Provider and browser limitations

- YouTube controls whether a video can be embedded. Private, removed, age-restricted, or embedding-disabled videos may show a provider error instead of playing.
- External HLS playback depends on provider CORS configuration and browser HLS/MSE support. The application does not proxy or bypass CORS.
- The frontend cannot verify a provider's access restrictions without requesting the external resource. Browser acceptance is required for each provider/stream configuration.

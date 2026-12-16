# Showcase video

`docs/media/showcase.mp4` is recorded from the running app and edited with [HyperFrames](https://hyperframes.heygen.com).
Start the production build (`pnpm build`, then `pnpm --filter @gravitum/api start` and
`pnpm --filter @gravitum/web start`) and run:

```sh
pnpm showcase:record
pnpm showcase:render
```

`showcase:record` runs `apps/web/showcase/record.ts`, which drives Chromium through each shot and saves the clips to
`docs/media/showcase/assets` (gitignored). Pass shot names to record only those, such as `pnpm showcase:record lab nudge`.
`rolling-at.json` gives the second at which each shot's action starts, and the `data-media-start` of each clip in
`docs/media/showcase/index.html` trims from about there, so adjust them if a new recording drifts. The tutor's answer is
scripted, so the video does not depend on a model. `showcase:render` needs FFmpeg and renders at 25 fps, the rate
Playwright records at, so scrolling does not judder.

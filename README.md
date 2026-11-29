# Road Ready SD

Road Ready SD is an iPhone study app for the South Dakota noncommercial driver knowledge exam. It offers short guided lessons, visual activities, spaced review, and three practice forms.

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm run dev
```

To check a change, use `npm run check`, `npm test`, and `npm run validate`. Use `npm run build` for the static offline build. Run `npx playwright install chromium webkit` and `npm run test:browser` for desktop and iPhone-profile browser coverage.

- [Curriculum source and review](docs/curriculum.md)
- [Cloudflare Pages and physical iPhone release checks](docs/release.md)
- [Story Mode save model and verification](docs/story-mode.md)
- [v0.1.0 build information and iPhone checks](docs/v0.1.0-preview.md)

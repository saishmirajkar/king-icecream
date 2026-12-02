# King Ice Cream

The current King Ice Cream website, exported from the Replit project as a standalone Next.js application.

## Run locally

Requires Node.js 20 or newer and pnpm.

```sh
pnpm install
PORT=3000 pnpm dev
```

Visit http://localhost:3000.

## Production

```sh
pnpm build
PORT=3000 pnpm start
```

Production builds use `.next-production`, separate from the development server's `.next` directory.

## Included

- All website pages, product imagery, fonts, and branding assets.
- The integrated scrolling storefront intro, with the original homepage retained below it.
- Product categories, section waves, and the scrolling journal showcase.

The website's source lives in `src/`, and static assets live in `public/`.
Build caches, dependencies, private workspace files, and environment secrets are not included.

The existing project configuration permits production builds despite pre-existing TypeScript issues in unused legacy components. `pnpm typecheck` reports these separately.

## Image credits

- Mysore Palace (home page intro): adapted from "[Front side view of Mysore Palace at Dusk](https://commons.wikimedia.org/wiki/File:Front_side_view_of_Mysore_Palace_at_Dusk.jpg)" by Shivamallika, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons. Changes: repainted in an animated-storybook style, with a painted twilight sky, moon and stars and a reflecting pool in place of the forecourt. The adapted scene (`public/images/palace/palace-storybook.webp`) and its sky mask (`public/images/palace/sky-mask.png`) are shared under the same CC BY-SA 4.0 licence. The banner, fireworks and lights are separate layers drawn over it.

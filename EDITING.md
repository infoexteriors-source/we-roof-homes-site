# Editing the We Roof Homes website

Eric owns the design. Tegora owns the technical side. This is how both work on the site without getting in each other's way.

## See the site on your computer

1. `npm install` (first time, or after pulling new changes)
2. `npm run dev`
3. Open http://localhost:3000

You don't need any keys. The Google reviews come from the live site automatically.

A few things act differently on your computer, on purpose:

- **Forms and calculators don't send.** You can click through them, but the last step says the request was not delivered. No lead, text or email goes out.
- **Address suggestions and embedded maps** may be missing, because they need a Google key.
- **The client console (`/os`)** only works on the live site.

## Make a change

1. Get the latest version: `git checkout main`, then `git pull`
2. Start a branch: `git checkout -b design/short-name`
3. Make your changes and check them at http://localhost:3000, on a phone-size window too
4. Commit, then `git push -u origin design/short-name`
5. Open a pull request on GitHub. Tegora is asked to review it automatically.

Please don't push straight to `main`. Merging doesn't publish the site: Tegora reviews, tests and then puts it live.

## Yours to change

| What | Where |
| --- | --- |
| Words on the pages | `lib/content.ts`, `lib/local-towns.ts`, and the page files in `app/` |
| Layout and sections | `app/**/page.tsx`, `components/` |
| Colors, fonts, spacing, animation | the `.css` files in `app/` |
| Photos and video | `public/assets/` |

Changing how a form looks is fine. Keep its field names and what happens on submit as they are.

## Please leave to Tegora

`worker/`, `app/api/`, `public/os/`, `deploy.sh`, `cloudflare.config.ts`, `vite.config.ts`, `next.config.ts`, `package.json`, and the files in `lib/` that handle leads, reviews, email and forms. If a design idea needs one of these, say so in the pull request and we'll do that part.

Page addresses, page titles and the verification tags in `app/layout.tsx` affect Google. Ask before changing them.

This repository is public, so never commit keys, passwords or customer details.

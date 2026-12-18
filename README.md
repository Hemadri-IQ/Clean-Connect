# Campus Cleanup Quest

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://campus-cleanup-quest.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4bf948e8-6273-4745-8dd6-39cd930a99a1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Deploy to Vercel

This project is configured for Vercel's TanStack Start deployment. Vercel detects the framework and build settings when you import the repository; do not set a static output directory or add a separate Nitro preset.

1. If this project is not already synced to GitHub, connect it from **Project Settings → Git** in Lovable.
2. In Vercel, choose **Add New → Project** and import the synced repository.
3. In the Vercel project settings, add the four variables listed in `.env.example` for the deployment environments you use. Use the same Lovable Cloud URL and publishable key for the `VITE_` and server-side versions. The publishable key is intended for app use; never use a service-role key.
4. Deploy. Vercel creates the site address; the existing Lovable Cloud database, sign-in and photo storage remain the app's backend.
5. To let sign-up confirmations, password resets and Google sign-in return to the Vercel site, add the production address followed by `/**` to **Lovable → More → Users → Settings → Advanced → Redirect URLs**. Add individual Vercel preview addresses there too if you need sign-in on previews.

Vercel deployments are separate from Lovable publishing: changes reach Vercel through the connected Git repository, while the Lovable-hosted site continues to use its own Publish flow.

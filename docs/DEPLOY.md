# Put the site online for free

You need a free GitHub account and a free Cloudflare account.

## 1. Upload to GitHub

**In the browser**

1. On GitHub, click **New repository**. Name it `apni-khidki` and choose Private or Public. Don't add a README, because there's one here already.
2. Click **uploading an existing file**.
3. Open this folder, select everything **inside** it and drag it in. `index.html` must sit at the top level, not inside another folder.
4. Click **Commit changes**.

Mac and Linux hide files that start with a dot, so `.github` and `.gitignore` may be missed. The site works without them. You only lose the automatic check.

**Or with Git**

```bash
cd apni-khidki
git init -b main
git add .
git commit -m "First version of Apni Khidki"
git remote add origin https://github.com/YOUR-NAME/apni-khidki.git
git push -u origin main
```

## 2. Connect Cloudflare Pages

1. Sign in at <https://dash.cloudflare.com>. A free account is enough.
2. While signed in, open <https://dash.cloudflare.com/?to=/:account/pages/new>. This goes straight to the Pages setup. The **Create application** button on the dashboard makes a Worker, which is a different product.
3. You should see "Get started with Pages".
4. Select **Import an existing Git repository**, then **GitHub**.
5. When GitHub asks, choose **Only select repositories** and pick `apni-khidki`.
6. Select the repository, then **Begin setup**.
7. Fill in:

| Setting | Value |
|---|---|
| Project name | `apni-khidki`. This becomes your address, so change it if it's taken |
| Production branch | `main` |
| Framework preset | None |
| Build command | `exit 0` |
| Build output directory | leave empty (the `/` is already filled in) |

8. Select **Save and Deploy**.

Your address will look like `https://apni-khidki.pages.dev`. From then on, every push to `main` goes live by itself. Button names may change a little over time.

Everything in the repository is served, including the README and these guides, even if the repository is private. Never put passwords or private notes in it.

## 3. After the first deploy

- **Sharing picture:** WhatsApp and other apps need a full web address. Add these inside `<head>` in `index.html`, with your real address:

```html
<meta property="og:url" content="https://YOUR-ADDRESS/">
<meta property="og:image" content="https://YOUR-ADDRESS/brand/share.jpg">
```

- **Test on a phone:** open the 360° view, a project page and compare.
- **Own domain (optional, paid yearly):** buy it anywhere, then add it under **Custom domains** in the Pages project.

## Using something else?

Any static host works, because there's nothing to build. Check its rules on commercial use first. Vercel's free Hobby plan is for non-commercial use only. The security and caching rules in `_headers` may need rewriting for another host.

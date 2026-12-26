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

1. In the Cloudflare dashboard, create a new **Pages** project and choose to import a Git repository.
2. Pick `apni-khidki`.
3. Use these build settings:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | leave empty |
| Build output directory | `/` |

4. Deploy. You get an address ending in `.pages.dev`.

From then on, every change you push to GitHub goes live by itself. Cloudflare moves its menus around now and then, so the button names may differ a little.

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

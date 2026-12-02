# Mzalendo — React + Firebase

Mzalendo is being built as a Kenyan art and artist community: a place to discover artworks, learn about artists, save favourite pieces, explore by category, get personalised recommendations and translate Swahili/English artist stories. It is **not** an ecommerce checkout site. The project has no cart, checkout, or public artwork prices.

This folder contains the application source, original artwork/street assets, Firebase rules and indexes, a Firebase Cloud Function for the language companion, and the original Artisan Participation Agreement inside `src/legal/`.

## 1. Requirements

- Node.js 20 or newer
- npm
- A Firebase project you own
- Firebase CLI (`npm install -g firebase-tools` or use `npx firebase-tools`)
- An OpenAI API key only if you want to enable the language companion

## 2. Start the React app locally

From this folder:

```bash
npm install
cp .env.example .env
npm run dev
```

The site opens at the local Vite address shown in the terminal (usually `http://localhost:5173`).

Without Firebase credentials, the site runs in **preview mode**. It displays sample artworks from the included local assets so the pages can be explored, but sign-up, sign-in, publishing, account likes, enquiries and translation are not live. Sample artwork entries are explicitly marked as preview content and are not real artist submissions.

## 3. Create and connect your Firebase project

1. Open the Firebase Console and create a project you own.
2. Add a **Web App** to the project and copy its SDK configuration.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. In **Authentication → Settings**, set a Firebase password policy with a minimum length of 10 characters (and stronger composition requirements if suitable), and enable email-enumeration protection where available.
5. In **Authentication → Settings → Authorized domains**, add your local development host and your deployed domain.
6. In **Authentication → Templates → Password reset**, configure the custom action URL to your deployed app's `/reset-password` route if you want to use Mzalendo's in-app reset form. The Firebase action link must deliver its `oobCode` to that route; if you keep Firebase's default hosted action handler instead, use its reset page and return visitors to `/login` after completion.
7. Create a **Cloud Firestore** database.
8. Enable **Cloud Storage**.
9. In this project, copy `.env.example` to `.env` and fill in the six `VITE_FIREBASE_*` values from your Firebase Web App configuration. Keep `.env` out of Git.
10. Set `VITE_FIREBASE_FUNCTIONS_REGION=us-central1` unless you change the region in `functions/index.js` too.
11. Restart `npm run dev` after editing `.env`.

Firebase's browser configuration is expected to be present in a client app. It is **not** a secret. Firestore Rules, Storage Rules, Authentication and App Check are what protect your data. Never place an OpenAI key, Firebase Admin service-account JSON, or payment-provider secret in a `VITE_*` variable.

## 4. Deploy Firebase rules and indexes

Log in and select your own project:

```bash
npx firebase-tools login
cp .firebaserc.example .firebaserc
```

Edit `.firebaserc` and replace `YOUR_FIREBASE_PROJECT_ID` with your real Firebase project ID. Then deploy the rules and indexes:

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage
```

The supplied rules are deliberately restrictive:

- Every account can read and create only its own private profile.
- The artist/customer role is fixed at account creation and cannot be changed by the user later.
- Newly created users can write their initial profile before email verification, so the verification screen works.
- Publishing artwork, editing artist profiles, saving likes, following artists, uploading images and sending artwork enquiries require a verified email.
- Artists can edit only their own artwork and private artist profile.
- Public visitors can read only published artwork and a separate, minimal `publicArtists` profile projection. Agreement acceptance, account email and private artist-profile fields are not exposed by the public directory. An artist is listed only after email verification and an explicit opt-in to make their profile public.
- Draft artwork files are not publicly readable through the Storage rules. Note that Firebase download-token URLs are bearer links; anyone who obtains a generated URL may be able to view that image, so do not share draft image URLs or upload confidential material.
- Enquiries are visible only to their sender, the artist concerned, or a server-authorised administrator.
- All paths not explicitly allowed are denied.

Deploy the supplied indexes before using the artist portfolio and enquiry views. Firestore may also show a console link if a new query requires an additional index.

## 5. How sign-up and dashboards work

The account choices are deliberately separate:

- `/signup/customer` — art lovers and collectors. They can save artworks, follow artists, set interests and use the personalised discovery page. Guest preferences and saves stay on the current device and can be migrated when they create/verify an account.
- `/signup/artist` — artists and studios. They create a private artist account/profile, select their art forms and must accept the original Artisan Participation Agreement before an account is created. Artist profiles are not placed in the public directory until the artist verifies their email and chooses to publish the profile from the Artist Studio.

Firebase Authentication manages identity. Firestore `profiles/{uid}` stores the account role. A verified customer is routed to `/customer/dashboard`; a verified artist is routed to `/artist/dashboard`. `/dashboard` performs that role-based redirect. The role is not selected from a query string or trusted from the browser after account creation.

Email verification is required before protected dashboards and write actions. The login screen will return unverified accounts to the verification step, where they can resend the message and check verification status.

## 6. Artwork and discovery

Artists can create drafts, publish, edit, archive or remove their artwork. Each artwork supports a title, category, medium, location, description, story, image and discoverability tags. Accepted image types are JPG, PNG and WebP; maximum image size is 5 MB.

Customers can save artworks, follow public artist profiles and choose categories/themes. The initial recommender is a transparent preference/like-based ranking with a little randomness among highly relevant items. Guest preferences are stored locally; signed-in verified account preferences and likes are stored in Firestore. It is **not** a trained or AI recommendation model yet, and it does not sell ranking placement. As real usage builds, its weights can be evaluated and improved.

Artwork enquiries are messages, not purchase orders. The visitor is told that their name/email/message are shared with the artist so the artist can respond. Mzalendo does not process payments in this version.

## 7. Mzalendo Language Companion (Swahili ↔ English)

The chat interface is included, but it needs a deployed Firebase Cloud Function and an OpenAI API key before it can answer.

1. Register the web app in **Firebase App Check** and select the reCAPTCHA Enterprise provider.
2. Add the site key to `.env` as `VITE_FIREBASE_APPCHECK_SITE_KEY` and restart the app.
3. Install the Cloud Function dependencies:

   ```bash
   cd functions
   npm install
   cd ..
   ```

4. Add the OpenAI API key to Firebase Secret Manager (the CLI prompts for the value):

   ```bash
   npx firebase-tools functions:secrets:set OPENAI_API_KEY
   ```

5. Deploy the function:

   ```bash
   npx firebase-tools deploy --only functions
   ```

The function requires Firebase Authentication, verified email and a valid App Check token. It limits each user to 30 translation requests per UTC day and each input to 2,500 characters. The last eight chat turns may be sent to the translation service so follow-up questions have context. The chat transcript is kept in the browser's current page state; the function does not write the text into Firestore and sends `store: false` to the OpenAI Responses API. The request is still processed by the configured AI provider, so visitors should not paste passwords, identity documents or other private information.

The default model is `gpt-6.2-sol`. You can optionally override it with `OPENAI_MODEL` in `functions/.env` (copy `functions/.env.example` first). The OpenAI API is separately billed to the account that owns the key. Set usage budgets/alerts in that account and adjust the daily limit in `functions/index.js` to suit your budget.

For local development with App Check, use Firebase's documented debug-token flow and register the generated debug token in the Firebase Console. Never commit a real debug token. The function enforces App Check, so it will not work until the app is correctly registered. For production, enable App Check enforcement for the Firebase products you use (Authentication if available for your project, Cloud Firestore, Cloud Storage and Cloud Functions) only after the production app has been registered and you have checked App Check metrics. A site key alone does not turn on backend enforcement.

## 8. Deploy the website

Build and deploy Hosting:

```bash
npm run build
npx firebase-tools deploy --only hosting
```

Or deploy Hosting, rules, indexes and Storage together:

```bash
npm run deploy
```

Deploy the translation function separately after its dependencies and secret are configured:

```bash
npm run deploy:functions
```

The SPA rewrite in `firebase.json` routes deep links (for example `/artist/dashboard` and `/artwork/:id`) through `index.html`. Baseline browser security headers are configured in Firebase Hosting.

## 9. Original agreement and legal content

The complete original **Artisan Participation Agreement** from the supplied Kenyan Artisans project is preserved in `src/legal/agreement-content.html`, imported by `src/pages/Agreement.jsx`, and displayed at `/artisan-participation-agreement`. It is not placed in `public/`. The original agreement body is retained; only the surrounding Mzalendo navigation/print controls are handled by React. Artists must actively accept version `2026-10-30-v1` during sign-up, and that acceptance/version is recorded in their Firestore artist profile.

The agreement contains legal, data-protection and pilot-stage language from the original project. Have a Kenyan lawyer review it before launch, especially because the product direction is now community/gallery-first rather than a transaction marketplace. This project does not invent or replace the source agreement with a new legal document.

## 10. Protecting your code and accounts

- Keep your GitHub source repository private while developing.
- Enable two-factor authentication on GitHub, Firebase, Figma and the email account used for recovery.
- Keep yourself as the repository owner and avoid sharing account passwords.
- Give collaborators the minimum permissions needed. Prefer read-only access until there is a reason to grant write access.
- Use feature branches and pull requests. Inspect `git diff` before accepting changes.
- Keep `.env`, service-account credentials, OpenAI API keys and any future M-Pesa secrets out of Git.
- Keep a second backup of the source ZIP/repository outside the development laptop.
- Enable Firebase App Check for production after registering the correct production app and reviewing its metrics.
- Review Firestore and Storage rules before adding a new feature; never use open rules such as `allow read, write: if true`.

Example first Git setup:

```bash
git init
git add .
git commit -m "Create Mzalendo React Firebase foundation"
# Create a PRIVATE GitHub repository named mzalendo, then add its remote:
git branch -M main
git remote add origin YOUR_PRIVATE_GITHUB_REPOSITORY_URL
git push -u origin main

git switch -c feature/next-feature
```

**Important limitation:** A private GitHub repository protects the source repository, not the JavaScript that a browser downloads when the website is deployed. Do not put secrets or privileged business logic in frontend files. Keep privileged operations in Cloud Functions and restrict data with Firebase Security Rules.

## 11. Current implementation boundaries

- No Supabase SDK, URL, key or client is used in this project.
- No public artwork prices, shopping cart, checkout or payment integration are included.
- An admin moderation dashboard and pre-publication review queue are not yet implemented. Verified artist accounts can publish directly. Before opening submissions to a large public audience, consider adding a moderation queue, report/flag process and a custom-claim-controlled admin workflow.
- The old seller-verification form collected ID documents and payment details to enable direct-to-seller payments. That workflow is intentionally not included in this community/gallery version because Mzalendo does not process payments. Do not reintroduce ID or banking-data collection unless the product genuinely needs it and a secure, legally reviewed process is in place.
- The language assistant requires your Firebase project, App Check setup, Cloud Functions deployment and OpenAI key.
- Firebase Storage download URLs are bearer links: anyone who obtains a generated image URL may be able to view that image. Do not upload sensitive or confidential images, and avoid sharing draft-image URLs. A later hardening step can replace token URLs with authenticated image delivery.
- Sample artworks are demo-only preview content. Replace or remove them before public launch if the image rights/credits are not confirmed.

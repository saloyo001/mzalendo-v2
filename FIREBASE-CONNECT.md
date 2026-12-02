# Mzalendo Firebase configuration patch

This patch adds the Firebase Web App values supplied by the project owner to `.env` and links Firebase CLI to project `mzalendo-2` using `.firebaserc`.

## Apply it

Extract the contents of this ZIP into the root of `~/learners/mzalendo-firebase`, merging files. It should place `.env` and `.firebaserc` next to `package.json`.

Then, in that project folder:

```bash
# Confirm the two files exist without printing the API key.
test -f .env && echo '.env exists'
test -f .firebaserc && echo '.firebaserc exists'

# Check only whether required values are set.
for key in \
  VITE_FIREBASE_API_KEY \
  VITE_FIREBASE_AUTH_DOMAIN \
  VITE_FIREBASE_PROJECT_ID \
  VITE_FIREBASE_STORAGE_BUCKET \
  VITE_FIREBASE_MESSAGING_SENDER_ID \
  VITE_FIREBASE_APP_ID
do
  grep -q "^${key}=." .env && echo "$key: set" || echo "$key: missing"
done

# Authenticate Firebase CLI, then verify the selected project.
npx firebase-tools login
npx firebase-tools use

# Restart Vite after changing .env.
npm run dev
```

When `firebase-tools use` prompts for a project, choose `mzalendo-2` (or verify the active project using `npx firebase-tools projects:list`).

## Notes

- `.env` is ignored by the project's `.gitignore`; do not commit it.
- The Firebase Web API key is intended for browser configuration, but should still be restricted to the required Google APIs and your local/production web referrers in Google Cloud Console.
- The provided measurement ID is not included because the current `src/lib/firebase.js` does not initialize Analytics. Authentication, Firestore, Storage and Functions do not require Analytics.
- App Check is intentionally not enabled in this patch. Add a reCAPTCHA Enterprise site key after registering an App Check app in Firebase Console. The translation Cloud Function enforces App Check, so translation requests will not work until App Check is configured and deployed.
- The Functions region is kept at `us-central1`, matching both the supplied environment setting and `functions/index.js`.
- Firestore and Storage are not created or deployed by writing these files. Their setup and rules deployment are separate Firebase Console/CLI steps.
- Do not put an OpenAI API key, Firebase Admin service-account JSON, or other private server credential in any `VITE_` variable.

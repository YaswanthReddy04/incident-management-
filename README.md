<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/0c77348b-e9e1-4ccf-9d92-61230eefe05a

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key.
   - Install the new backend function dependencies:
     `cd functions; npm install`
   - Deploy the secure server proxy key using Firebase secrets:
     `firebase functions:secrets:set GEMINI_API_KEY`
     Then paste your key when prompted.
   - For a one-line PowerShell command instead, use:
     `"AIzaSyCaOllw5GiVSnuEkfAhOkPfiyteCAjSEe0" | firebase functions:secrets:set GEMINI_API_KEY --format=text`
   - This app now sends ChatOps requests to a server-side function, so it can work for everyone who opens the published site.
3. Run the app:
   `npm run dev`

## Deploy

1. Build the app:
   `npm run build`
2. Deploy both hosting and functions:
   `firebase deploy --only "hosting,functions"`

## Deploy

1. Build the app:
   `npm run build`
2. Deploy both hosting and functions:
   `firebase deploy --only hosting,functions`

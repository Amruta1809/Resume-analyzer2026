# Resume Analyzer

Resume Analyzer is now set up for Netlify deployment using:

- A static frontend in `public/index.html`, `public/styles.css`, and `public/script.js`
- A Netlify serverless function in `netlify/functions/analyze.js`
- OpenRouter for the resume analysis response

## Deploy To Netlify

1. Push this project to GitHub.
2. In Netlify, create a new site from that repo.
3. Set the environment variable `OPENROUTER_API_KEY` in:
   `Site configuration -> Environment variables`
4. Deploy the site.

Netlify will use:

- Publish directory: `public`
- Functions directory: `netlify/functions`

These are already defined in `netlify.toml`.

## Local Development

This project was originally built as a Streamlit app and those Python files are still in the repo.
For the Netlify version, the main entrypoint is `public/index.html`.

If you want to run the old Streamlit version locally:

```bash
pip install -r requirements.txt
streamlit run app.py --server.headless true --server.port 8501
```

If you want to run the Netlify version locally, the simplest path is with the Netlify CLI:

```bash
npm install -g netlify-cli
netlify dev
```

## Required Environment Variable

```bash
OPENROUTER_API_KEY=your_key_here
```

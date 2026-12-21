# jobHunter

Chrome extension that fills a job application form from a profile stored in the browser. It never submits the form.

## Load the extension

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select this repository folder (the one that contains `manifest.json`).

## Try the sample form

1. Click the jobHunter icon.
2. Click **Load fake sample**, then **Save profile**. The sample profile is fake (`Alex Example`, `alex.example@example.com`).
3. Click **Open sample form**.
4. Click the jobHunter icon again, then **Fill this page**.
5. Check the filled fields. Answer the extra questions jobHunter asks, then save. Those answers are reused the next time you fill.
6. Submit only if you choose to. The extension does not click **Submit application**.

The profile lives in `chrome.storage.local`. There is no account and no server.

## What this version fills

- Contact fields such as name, email, phone, and address
- Portfolio, LinkedIn, GitHub, and website links
- Experience and education in newest-first order, including aliases such as role/position/title, description/summary/responsibilities, and school/university/college
- Extra answers you saved from earlier forms

## What this version does not fill

- File uploads such as a resume
- Fields with no recognizable label or name
- Anything after fill: it never submits, logs in, or sends data to a server

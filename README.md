# Exam Seat Plan Generator (Free-hosted web app)

## What it does
- Upload up to 3 attendance sheets (Excel/CSV).
- Map which columns are **Student ID** and **Student Name**.
- Generates room-wise seat plans using fixed room layouts:
  - 1015/1016/1017: 5 columns × 5 seats
  - 1018/1019: 6 columns × 5 seats
  - 1021: 9 columns with capacities 7,7,6,6,6,6,6,6,7
- 1 subject: fills column-wise.
- 2 subjects: odd columns = Subject A, even columns = Subject B.
- 3 subjects: choose either
  - Split rooms (recommended), or
  - Cycle columns (A,B,C).

## Run locally
```bash
npm install
npm run dev
```

## Deploy free on Vercel
1) Push this project to GitHub
2) Import it in Vercel and deploy

## Printing / PDF
After generating, click **Print / Save PDF** or press Ctrl+P and choose **Save as PDF**.

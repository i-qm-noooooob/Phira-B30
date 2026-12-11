# Phira B30

A community-rating B30 website for Phira, inspired by the public PhiBot implementation.

## Current features

- Phira public profile lookup by numeric ID or profile URL.
- Live Suonasi community chart catalog synchronization.
- Community score-history import: online Phira records and manually entered Suonasi records for offline charts.
- P3 + B27 pool selection and Community RKS calculation.
- Clear distinction between Community RKS and official Phira RKS.

## Community B30 rules

- **P3:** up to three highest Phi plays, selected independently.
- **B27:** 27 highest-rated plays.
- **Community RKS:** sum of selected P3 + B27 ratings divided by 30. Missing slots count as zero.
- For accuracy `a` percent and community chart constant `d`: 100% gives `d`; below 70% gives zero; otherwise `((a - 55) / 45)^2 * d`.

A Phi play can appear in both P3 and B27, matching the public PhiBot community-pool implementation. This value is **not official Phira RKS**.

## Development

Node.js 20+:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `SUONASI_BOT_ID` and `SUONASI_BOT_SECRET` in the server environment (for example, Vercel Project Settings → Environment Variables). Keep both credentials private; never add real credentials to Git or expose them in client-side code.

Optional host override: `SUONASI_API_URL`.

## Deployment

Deploy the Next.js app to Vercel or another Node.js host. Configure the two Suonasi credentials before using the **TÍNH COMMUNITY B30** action. Without credentials, public Phira profile lookup still works, but Suonasi synchronization returns a configuration error.

## Reference

Independent implementation informed by [PhiBot WebUI](https://github.com/phibot-discord/webui), especially its public community-pool calculation and Suonasi catalog/score-history integration.

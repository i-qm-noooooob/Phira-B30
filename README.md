# Phira B30

A community-rating B30 website for Phira, inspired by the public PhiBot implementation.

## Status

Initial scaffold on the `develop` branch. The landing page and Phira public-profile lookup are implemented. Suonasi catalog authentication, full chart scan, offline score entry, B30 cards and leaderboard are next.

## Community B30 rules

- P3: up to three highest Phi (100%) plays, selected separately.
- B27: 27 highest-rated plays.
- Community RKS: sum of selected P3 + B27 ratings divided by 30. Missing slots count as zero.
- For accuracy `a` percent and community chart constant `d`: 100% gives `d`; below 70% gives zero; otherwise `((a - 55) / 45)^2 * d`.

This is **not official Phira RKS**. The site labels the value Community RKS.

## Development

Node.js 20+:

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local`. Suonasi bot credentials are server-only and must never be sent to the browser.

## Reference

Independent implementation informed by [PhiBot WebUI](https://github.com/phibot-discord/webui), especially its public community-pool calculation and Suonasi catalog integration.

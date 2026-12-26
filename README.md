# Korea Parcel Rate Finder (`kr-delivery-box`)

Compare **CU Budget Parcel (CU 알뜰택배)**, **GS25 Half-Price (GS25 반값택배)**, and **Korea Post Registered Counter Parcel (우체국 창구 등기소포)** rates by box dimensions (`cm`), weight (`g` / `kg`), and route (`Inland / Same-zone` vs `Jeju ↔ Mainland`) — 100% offline, zero ads, and no uploads.

- **Applicable Region**: South Korea (`KR`) domestic parcel services only — Category (A) region-locked tool (`data-region="KR"`).
- **Languages**: Korean (`ko`) and English (`en`), automatically detected from browser preference (unsupported languages fall back to `en`).
- **Public Directory**: [TaiOne Web Apps Directory](https://peterkuo.github.io/webApps/)
- **Live Site (pending GH Publisher deployment)**: `https://peterkuo.github.io/kr-delivery-box/`

## Features

- **Quick Presets**: Padded mailer (`25×18×4 cm`, `350 g`) and Korea Post Box #1–#5 standard dimensions.
- **Dimension & Weight Rules**:
  - **CU Budget Parcel**: Max sum `100 cm`, longest side `< 100 cm`, max weight `5 kg` (Inland `₩1,800` / `₩2,100` / `₩2,700`; Jeju↔Mainland `₩3,500` / `₩3,800` / `₩4,400`).
  - **GS25 Half-Price**: Max sum `80 cm`, max weight `5 kg` (Inland `₩1,900` / `₩2,300` / `₩2,700`; Jeju↔Mainland `₩3,600` / `₩4,000` / `₩4,400`; +₩500 surcharge above ₩300k item value).
  - **Korea Post Counter Registered**: Max sum `160 cm`, max single side `100 cm`, max weight `30 kg`; applies the higher tier between weight and `L+W+H` size (`₩4,000`–`₩13,000` inland D+1; +`₩2,500` for Jeju D+1 air).
- **Share & Deep Links**: Copy comparison summary or share URL hash (`#w=...&d=...&h=...&wt=...&u=...&z=...`) without storing personal data on any server.
- **Offline HTML**: Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to save a single-file portable copy (`offline.html`).

## Disclaimer

For local reference only (not formal legal or commercial advice). Rate tables reflect 2025–2026 public schedules from Korea Post Domestic Parcel Notice, GS25 CVSnet, and CUpost. Actual charges may differ due to app pre-booking discounts, remote island surcharges, or high-value fees.

## Page Views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/kr-delivery-box/` with no URL parameters, fragments, or user inputs. Local previews, offline launches, and downloaded HTML files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)

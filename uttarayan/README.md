# Kaai Po Che! – Uttarayan 3D

An original 3D open-world kite festival game for Android phones (landscape), with Gujarati, Hindi and English text.

- `index.html` is the whole game, built from `src/` with `npm install && npm run build` (Three.js + esbuild).
- `android/` wraps it in a small WebView app. The workflow `.github/workflows/uttarayan-apk.yml` builds `KaaiPoChe.apk` and attaches it to the `kaai-po-che-latest` release.

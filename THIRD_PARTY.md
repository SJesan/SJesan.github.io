# Third-party assets

- **Three.js** — <https://threejs.org>, version 0.170.0, MIT License.
  Vendored as a tree-shaken ES module build at `assets/vendor/three-lite.module.js`.
  Copyright © 2010–2024 three.js authors. It exposes only the classes the hero
  scene imports, built from `three@0.170.0` with esbuild, for example:

  ```sh
  npx esbuild three-lite-entry.js --bundle --minify --format=esm --outfile=three-lite.module.js
  ```

  where the entry file re-exports the handful of classes used by `assets/scene.js`.
  The upstream MIT license text is kept at `assets/vendor/LICENSE-three.txt`.
- **Space Grotesk** — Google Fonts, SIL Open Font License 1.1.
  Self-hosted Latin variable subset at `assets/fonts/space-grotesk-latin-var.woff2`.
- **JetBrains Mono** — Google Fonts, SIL Open Font License 1.1.
  Self-hosted Latin variable subset at `assets/fonts/jetbrains-mono-latin-var.woff2`.

No third-party scripts are loaded at runtime; all of the above are served from this repository.

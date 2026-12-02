# WebAssembly dependency

`MASS-7.3-66-wasm.json` contains the MASS 7.3-66 package built for R WebAssembly, exported without modifications from https://repo.r-wasm.org/bin/emscripten/contrib/4.6/MASS_7.3-66.tgz . Its JSON SHA-256 is `834f3b8d852fd9e63cdca098cceeac2149fd8d2237528b23f28c44f4fc6c11b1`.

MASS is GPL-2 or GPL-3. Its corresponding sources are at https://cran.r-project.org/src/contrib/MASS_7.3-66.tar.gz and accompany the desktop source distribution. License and author information remain inside the package manifest.

WebR 0.6.1 is pinned in package-lock.json. Its license is preserved in WebR-LICENSE.md. Source: https://github.com/r-wasm/webr/tree/v0.6.1 . The npm package supplies R 4.6.0 for WebAssembly; the native distribution uses R 4.6.2. Both use the same IsoplotR 7.2 package and application R scripts. Cross-runtime tests compare numerical results rather than claiming identical runtime binaries.

# Font licences

Every font in this folder is licensed under the SIL Open Font License, Version 1.1 (full text per family in `OFL-<family>.txt`).
The files are the unmodified Latin and Latin Extended variable WOFF2 subsets as published by the Fontsource project (npm `@fontsource-variable/<family>`), which repackages the Google Fonts builds.
In CSS they are registered under the family names `TWB <Name>` so they never clash with fonts a host page already uses.

| Family | CSS name | Files | Weights | Version (Fontsource) | Copyright | Licence |
|---|---|---|---|---|---|---|
| Inter | `TWB Inter` | `inter-latin-wght-normal.woff2`, `inter-latin-ext-wght-normal.woff2` | 100–900 | 5.3.0 | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) | SIL OFL 1.1, `OFL-inter.txt` |
| Manrope | `TWB Manrope` | `manrope-latin-wght-normal.woff2`, `manrope-latin-ext-wght-normal.woff2` | 200–800 | 5.3.0 | Copyright 2019 The Manrope Project Authors (https://github.com/sharanda/manrope) | SIL OFL 1.1, `OFL-manrope.txt` |
| Space Grotesk | `TWB Space Grotesk` | `space-grotesk-latin-wght-normal.woff2`, `space-grotesk-latin-ext-wght-normal.woff2` | 300–700 | 5.3.0 | Copyright 2020 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk) | SIL OFL 1.1, `OFL-space-grotesk.txt` |
| Nunito | `TWB Nunito` | `nunito-latin-wght-normal.woff2`, `nunito-latin-ext-wght-normal.woff2` | 200–1000 | 5.3.0 | Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito) | SIL OFL 1.1, `OFL-nunito.txt` |
| Fraunces | `TWB Fraunces` | `fraunces-latin-wght-normal.woff2`, `fraunces-latin-ext-wght-normal.woff2` | 100–900 | 5.3.0 | Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces) | SIL OFL 1.1, `OFL-fraunces.txt` |
| Source Serif 4 | `TWB Source Serif 4` | `source-serif-4-latin-wght-normal.woff2`, `source-serif-4-latin-ext-wght-normal.woff2` | 200–900 | 5.3.1 | Adobe (Source Serif project, github.com/adobe-fonts/source-serif; "Source" is a trademark of Adobe). The packaged licence file carries no copyright line. | SIL OFL 1.1, `OFL-source-serif-4.txt` |
| Playfair Display | `TWB Playfair Display` | `playfair-display-latin-wght-normal.woff2`, `playfair-display-latin-ext-wght-normal.woff2` | 400–900 | 5.3.0 | Copyright 2017 The Playfair Display Project Authors (https://github.com/clauseggers/Playfair-Display), with Reserved Font Name "Playfair Display". | SIL OFL 1.1, `OFL-playfair-display.txt` |
| JetBrains Mono | `TWB JetBrains Mono` | `jetbrains-mono-latin-wght-normal.woff2`, `jetbrains-mono-latin-ext-wght-normal.woff2` | 100–800 | 5.3.0 | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) | SIL OFL 1.1, `OFL-jetbrains-mono.txt` |
| Noto Sans Thai | `TWB Noto Sans Thai` | `noto-sans-thai-thai-wght-normal.woff2` | 100–900 | 5.3.0 | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/thai) | SIL OFL 1.1, `OFL-noto-sans-thai.txt` |

Noto Sans Thai is the Thai subset only (`unicode-range: U+0E01-0E5B, U+200C-200D, U+25CC`), unmodified from Fontsource `@fontsource-variable/noto-sans-thai`. It is not a font choice in the bar: the panel uses it for its own Thai labels, after its Latin faces, so Thai never falls to whatever the system has.

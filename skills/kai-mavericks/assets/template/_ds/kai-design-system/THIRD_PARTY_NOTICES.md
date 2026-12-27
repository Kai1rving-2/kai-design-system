# Third-party notices

The root `LICENSE` licenses original KAI project code under MIT. It does **not** replace the following upstream licenses.

## Fonts (bundled files and fonts embedded in preview)

- Inter — Copyright 2020 The Inter Project Authors, [upstream](https://github.com/rsms/inter). Latin variable regular via `@fontsource-variable/inter` 6.0.1.
- Newsreader — Copyright 2020 The Newsreader Project Authors, [upstream](https://github.com/productiontype/Newsreader). Latin variable regular and italic via `@fontsource-variable/newsreader` 6.0.1.
- Source Serif 4 — Copyright 2014–2023 Adobe, Reserved Font Name “Source”; [upstream license](https://github.com/adobe-fonts/source-serif/blob/release/LICENSE.md).
- DM Mono — Copyright 2020 The DM Mono Project Authors; [upstream license](https://github.com/google/fonts/blob/main/ofl/dmmono/OFL.txt).
- All four font families remain under SIL Open Font License 1.1. See [`fonts/LICENSE.txt`](fonts/LICENSE.txt) for notices and [`fonts/OFL.txt`](fonts/OFL.txt) for the complete terms. The bundled WOFF2 files are Latin subsets.

## Bundled preview runtime

- `preview.html` embeds React 18.3.1 and ReactDOM 18.3.1. The offline Mavericks template also ships both libraries in `designs/mavericks-colors/vendor/` and `skills/kai-mavericks/assets/template/vendor/`. [React MIT license](https://github.com/facebook/react/blob/v18.3.1/LICENSE)
- The offline Mavericks template ships `@babel/standalone` 7.29.0 as `designs/mavericks-colors/vendor/babel.js` and `skills/kai-mavericks/assets/template/vendor/babel.js`. [Babel MIT license](https://github.com/babel/babel/blob/v7.29.0/LICENSE)

> MIT License
>
> React and ReactDOM: Copyright (c) Facebook, Inc. and its affiliates.
>
> Babel: Copyright (c) 2014-present Sebastian McKenzie and other contributors.
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## Referenced projects

- [Caho1/open-claude-ui](https://github.com/Caho1/open-claude-ui) is a reference for interaction ideas. The local reference copy includes an [MIT license](https://github.com/Caho1/open-claude-ui/blob/main/LICENSE) with Copyright (c) 2026 Caho1; the KAI implementations describe independent adaptation rather than wholesale code copying.
- The CLIProxyAPI launcher example and its local icon assets were excluded from this repository because their separate redistribution rights were not confirmed.

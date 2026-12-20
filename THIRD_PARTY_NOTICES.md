# Third-party notices

## Random dot-matrix home whale frames

The optional ambient random dot-matrix whale in `client.js` adapts the dotted-frame renderer and artwork from DeepSeek Harness:

- Package: `@deepseek-ai/dsh-client-ui-brand-official` (`src/client/home-whale/renderer.ts`, `src/client/home-whale/artwork.ts`, `src/client/assets/breach-atlas.webp`), version 0.3.0-rc.4.
- Changes: a fixed, click-through viewport canvas renders only the dotted matrix animation on a randomized timer, position and scale across all pages. It does not use the character fill and does not replace the original home decoration.
- Bundled file: `lib/assets/breach-atlas-43c5305a3d4d.webp` (SHA-1 prefix 43c5305a3d4d).

The upstream package is distributed under the following license:

MIT License

Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## DeepSeek usage monitor

The integrated balance, token and cost monitor in `lib/monitor-platform.mjs`, `lib/monitor-service.mjs`, `lib/monitor-host.mjs` and the nested browser plugin in `client.js` is adapted from [moyuer233/dsh-deepseek-monitor](https://github.com/moyuer233/dsh-deepseek-monitor) v0.4.4 (MIT). The local usage proxy, proxy accounting, pricing, CLI tools, and their UI were removed. The upstream copyright and MIT permission text are retained below.

MIT License

Copyright (c) 2026 dsh-deepseek-monitor contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

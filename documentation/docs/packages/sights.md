---
sidebar_position: 11
---

# sights
Shared data for the capture Sights.

![npm latest package](https://img.shields.io/npm/v/@monkvision/sights/latest.svg)

## Overview
A "Sight" in the MonkJs SDK corresponds to a point of view at which the user can take a photo of its vehicle during an
inspection. Sights are crucial in the proper functionning of the SDK, because taking good pictures of the vehicle will
result in better results from the damage detection AI. This is why our R&D has spent a lot of time carefully designing
the Sights used in the SDK to maximize the performances of our AI models.

This package exposes the Monkvision sights info. The exported data contains sights label translations, vehicle type
info, sight overlays (SVG) as well as miscellaneous sight details. This package is required if you are planning on using
the standard Monkvision Capture workflow, of simply if you ar planning on using sights at all.

## Complete Documentation
As every other package in the SDK, please refer to
[its README file](https://github.com/monkvision/monkjs/blob/main/packages/sights/README.md) for a complete
documentation on how this package works.

## Sights JSON API
The sights data is also published as static JSON files on this documentation website, which can be fetched with
simple `GET` requests (no authentication, CORS enabled). These files are regenerated every time the documentation is
deployed, and always match the latest released version of `@monkvision/sights`.

| Endpoint                                                   | Description                                         |
|------------------------------------------------------------|-----------------------------------------------------|
| `https://monkvision.github.io/monkjs/api/sights.json`      | Index of every sight, keyed by sight ID.            |
| `https://monkvision.github.io/monkjs/api/sights/<id>.json` | Details of one sight.                               |
| `https://monkvision.github.io/monkjs/api/sights/<id>.svg`  | Overlay of one sight, as an SVG image.              |
| `https://monkvision.github.io/monkjs/api/vehicles.json`    | Details of every vehicle used in the sight overlays. |
| `https://monkvision.github.io/monkjs/api/labels.json`      | Translations of every sight label.                  |

Note that the `.json` extension is required. Example :

```bash
curl https://monkvision.github.io/monkjs/api/sights/jgc21-QIvfeg0X.json
```

In each sight, the inline `overlay` SVG is replaced by an `overlayUrl`, the reference picture is available as
`referencePictureUrl`, and `pageUrl` links to the sight on the [Sights page](/Sights).

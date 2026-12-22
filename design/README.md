# Design

One source for the look of the web and Android apps.

- `tokens.json`: colours (light and dark), the mascot palette, corner radii and motion speed.
- `svg/`: logo and illustrations.

Android generates its theme colours and vector drawables from these at build time. The web app imports them directly. Edit here, never in the generated output.

# Sine, Cosine, Rotation

An interactive short course in six steps, from the unit circle to rotation matrices, set behind a rainy cabin window in a pine forest.

**Live page:** https://aaronshifeng.github.io/sine-cosine-rotation/

## What's inside

1. **Unit circle**: cos θ = x and sin θ = y. Drag the point; special angles show exact values like √3/2.
2. **Core formulas**: six identities (sin²θ + cos²θ = 1, angle addition and more), each with a one-line reason and a live check.
3. **Waves**: y = A·sin(2πft + φ) drawn as a 3D helix whose shadows are the sine and cosine waves, with Ferris wheel, mains power, spring and Wi-Fi examples.
4. **Rotation matrix**: derived from the angle-addition formulas, then used to move a two-joint robot arm. Click anywhere and it reaches for that point.
5. **Rotation in 3D**: yaw, pitch and roll combined into a 3×3 matrix that steers a drone.
6. **Real world**: the day's temperature as a sine wave, plus electricity, music, engines, photo rotation, GPS and Wi-Fi.

Also on the page:

- A snowman whose thermometer shows the current temperature where you are, if your browser shares its location. If it doesn't, you can set the temperature with a slider.
- Soft background music generated live in the browser from sine waves, with an optional rain sound. Press play in the bottom-right corner.

## Run it

It's a single file. Open `index.html` in a browser, or use the live page. Three.js and the fonts load from public CDNs, so you need an internet connection.

## Privacy

If you allow location, your position is rounded to about 1 km and sent only to [Open-Meteo](https://open-meteo.com) to look up the temperature. Nothing else leaves your browser.

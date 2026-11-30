# Sine, Cosine, Rotation

Animated explainers for maths, data and AI, set behind a rainy cabin window in a pine forest.

**Live page:** https://aaronshifeng.github.io/sine-cosine-rotation/

## What's inside

Six tabs along the top. Each one animates its topic step by step.

1. **Sin · cos · tan**: the unit circle with the tangent line and a sin/cos/tan graph strip, the core formulas, waves as a 3D helix, the rotation matrix driving a robot arm, 3D rotation steering a drone, and real-world uses.
2. **R data verbs**: cells glide between tables as `|>`, `%>%`, `->`, `filter()`, `select()`, `mutate()`, `arrange()`, `group_by()`, `summarise()`, `ungroup()`, the joins and the pivots run on a small weather table.
3. **Python structure**: packages, modules, classes, functions, methods and objects, plus what `import`, a function call, `self` and inheritance actually do.
4. **ML models**: ARIMA and every model on the [MathWorks machine learning models page](https://www.mathworks.com/discovery/machine-learning-models.html) (linear, nonlinear, GLM, Gaussian process, GAM, tree ensembles, SVM, decision tree, neural network, naive Bayes, k-nearest neighbours, discriminant analysis), each trained live in the browser.
5. **LLMs & agents**: tokens and embeddings, pre-training, attention, post-training, sampling with a temperature slider, and an agent calling tools in a loop.
6. **Statistics**: bootstrap, permutation test, central limit theorem, confidence intervals, p-values, Type I and Type II errors, t-test, F test and ANOVA, simulated thousands of times.

Each tab opens with an animated isometric machine whose working is the idea: a crank bench (sin, cos and tan), a card-sorting conveyor (dplyr verbs), a workshop cabinet with a stamping press (Python packages, modules, classes and objects), a bead-sorting tray with a trainable fence (a classifier learning), a daisy-wheel token press with a robot arm (sampling and an agent's tool call) and a Galton board (the bell curve, with gate clips around the central bins). They are built with the Anatomy isometric kit (MIT License); the build scripts are in `figures/`. To rebuild one, run `node figures/<name>/build.mjs`, then `python3 figures/embed.py`; the scripts read the kit from `~/.claude/skills/anatomy`, or from the folder in `ANATOMY_KIT`.

Also on the page:

- A snowman whose thermometer shows the current temperature where you are, if your browser shares its location. If it doesn't, you can set the temperature with a slider.
- Soft background music generated live in the browser from sine waves, with an optional rain sound. Press play in the bottom-right corner.

## Run it

It's a single file. Open `index.html` in a browser, or use the live page. Three.js and the fonts load from public CDNs, so you need an internet connection.

## Privacy

If you allow location, your position is rounded to about 1 km and sent only to [Open-Meteo](https://open-meteo.com) to look up the temperature. Nothing else leaves your browser.

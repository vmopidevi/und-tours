# Contributing

Thanks for helping build campus. Mopi ([@vmopidevi](https://github.com/vmopidevi)) decides what goes in and is the only one who publishes to https://und.tours. Merging a change does not publish it.

## How a change gets in

1. **Open an issue first.** Say what you want to build and wait for a yes, so two people don't build the same thing.
2. **Fork the project** and make a branch in your fork.
3. **Build one thing.** One building or one feature per pull request.
4. **Run the checks:** `cd Source && npm run check && npm run build`.
5. **Look at it yourself** with `npm run preview`, at computer and phone size, in all three lights (press T).
6. **Send a pull request** with before and after screenshots.

Mopi may ask for changes or say no. Please don't take it personally.

## Ask before changing these

They affect everything, so agree on it in an issue first: `world.mjs`, `template.html`, `navigation.mjs`, `landmark-plan.mjs`, `extras/chase.mjs` (the camera), `modes.mjs` and `map.mjs`.

## Rules

- **Don't make things up.** No invented inscriptions, names or details. Say what is measured and what is an estimate, and link your sources in `Source/REFERENCES.md`.
- **Real places are welcome, signs and logos included.** If LaFun has a Taco Bell, build the Taco Bell.
- **The one exception is Notre Dame's own logos:** no monogram, leprechaun, shamrock or wordmarks.
- **Don't commit photos of campus.** Link to them. Only add images or models that are CC0 or that you made, and record the author, link and license.
- **Don't build from Google 3D imagery.** Its terms don't allow it.
- **No people** except the visitor's own character.
- **Keep the credits,** including OpenStreetMap and the "unofficial" note.
- **Keep it fast on phones.** The first download has to stay under 1.3 MB, which the build checks.
- **Never weaken a test to make it pass.**
- **No analytics, trackers, new dependencies or outside requests** without asking.

## Finding your way around

- One unit is one metre. X is east, Y is up, Z is south.
- Simple campus buildings come from the map in `Source/halls.mjs`. Detailed ones have their own files, like `main.mjs`, `basilica.mjs` and `sorin.mjs`.
- `Source/navigation.mjs` controls where you can walk. Today it stops at the edge of God Quad.
- `Source/README.md` explains the rest.

## Using AI

Go for it. This was built with Claude and Codex. `AGENTS.md` gives your agent the rules. You are still responsible for what you send, so run it and look at it first.

## License

By sending a pull request, you confirm the work is yours to give and agree to license it under [AGPL-3.0](LICENSE).

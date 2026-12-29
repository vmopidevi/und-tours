# God Quad in 3D: instructions for AI agents

Read CONTRIBUTING.md first. Its rules apply to you. Then read Source/README.md for how the walk is built.

- Edit the modules and `Source/template.html`. Never edit generated files: `Source/index.html`, `Source/web-dist/`.
- Stay inside the one building or feature you were asked for. Ask before touching the shared files listed in CONTRIBUTING.md.
- Metres. +X east, +Y up, +Z south. Everything has to work in all three lights: golden hour, midday and twilight.
- Never invent inscriptions, names or features. Mark estimates. Record sources in `Source/REFERENCES.md`.
- Real businesses, signs and logos are fine. No University marks, campus photos, Google 3D imagery, trackers or new dependencies.
- Keep shadows static, avoid flicker and popping, and batch repeated geometry. Phones matter as much as looks.
- Finish with `cd Source && npm run check && npm run build`, then look at it with `npm run preview`. Never weaken a test to make it pass.
- Never deploy or publish.

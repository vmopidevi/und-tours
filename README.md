# God Quad in 3D

Walk around Notre Dame's God Quad in your browser: **https://und.tours**

![The Main Building and Golden Dome from the 3D walk](Source/assets/cover.jpg)

Walk, ride a scooter, drive a golf cart or fly. Everything is drawn live in the browser with [Three.js](https://threejs.org). There is no game engine, no account and no tracking code in the walk.

God Quad is the detailed part: the Main Building and Golden Dome, the Basilica of the Sacred Heart, the World War I Memorial Door, Sorin Hall and Washington Hall. The rest of campus is simple for now, and that is where help is welcome.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
git clone https://github.com/vmopidevi/und-tours.git
cd und-tours/Source
npm ci
npm run build
npm run preview
```

Then open http://127.0.0.1:4267/.

## Add something

Read [CONTRIBUTING.md](CONTRIBUTING.md). In short: open an issue, fork, build one thing, send a pull request. [@vmopidevi](https://github.com/vmopidevi) reviews every change and is the only one who publishes to und.tours.

## License

- **Code and original 3D models:** [AGPL-3.0](LICENSE), © 2026 Vaibhav Mopidevi and contributors. If you run a changed version online, you have to share its source.
- **Map data** (`Source/data/core.geojson`): © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **Textures, sky and character parts:** CC0, from [Poly Haven](https://polyhaven.com), MakeHuman and Quaternius. Details are in [Source/README.md](Source/README.md) and [Source/REFERENCES.md](Source/REFERENCES.md).
- **Three.js:** [MIT](Source/THREE-LICENSE.txt).

This is an unofficial project. It is not affiliated with or endorsed by the University of Notre Dame, and this license gives no rights to the University's names, logos or marks. Buildings are interpreted from maps, public records and photographs, not surveyed.

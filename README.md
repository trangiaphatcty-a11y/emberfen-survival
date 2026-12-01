# emberfen-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/trangiaphatcty-a11y/emberfen-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/trangiaphatcty-a11y/emberfen-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfen** is an offline HTML5 twilight-marsh survival game built with plain ES modules, procedural Canvas 2D art, dynamic radial firelight, and Web Audio synthesis. Gather timber, flint, bog iron, reeds, and wild berries by day; craft tools, spears, campfires, timber walls, spike traps, and lean-to shelters; and fend off Bog Boars and Ash Stalkers through the night.

## Run it

```sh
node serve.ts
```

Then open `http://localhost:8080` in a desktop browser.

### Controls
- **WASD / Arrow keys**: Move (`Shift` to sprint)
- **Left Click / Space**: Gather resources, swing weapon, or place selected structure
- **E / Right Click**: Eat food or stoke nearby campfire with Timber
- **1–8**: Select inventory hotbar slot
- **C**: Toggle crafting drawer (`F` Campfire, `T` Torch, `G` Flint Spear, `B` Timber Wall, `V` Spike Trap, `H` Shelter, `R` Roast Berries)
- **M**: Mute/unmute synthesized audio

### Generate Dossier Output

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>

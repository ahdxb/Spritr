# Working on Spritr

Read [PROJECT.md](PROJECT.md) at the start of each Spritr chat. Check the current status and any agreed next steps. There may be no scheduled work. Check [the API](docs/API.md) for implemented behaviour and [the test record](docs/TESTING.md) for verification limits.

Keep the agreed roadmap separate from proposals. Handle routine implementation choices independently. When a product decision needs user input, explain the trade-off briefly in plain English and ask about one decision at a time.

**Spritr provides the tools and enforces the constraints. The game designer determines how to use them to achieve the desired visual result.** When a scene looks wrong, check the [design principles](PROJECT.md#design-principles) and documented rendering behaviour first. Fix rendering errors in Spritr. When rendering is correct, tune the game's artwork and parameters. Use examples to show effective choices without making them requirements for every game.

Treat the virtual screen as the console screen. Keep fractional motion until final projection, then snap to one shared virtual pixel grid. Compose all game layers there before integer scaling and display effects. Never use physical pixels, display density or interpolation to add intermediate game positions. Check this invariant when changing scrolling, drawing or presentation.

As work progresses, record agreed decisions and any next task in PROJECT.md. Update the API and examples when behaviour ships in the code. Record checks actually run in [TESTING.md](docs/TESTING.md), distinguishing physical devices from simulations. Move superseded results to [the test history](docs/TEST-HISTORY.md). Keep the README focused on the released version.

Keep local preparation separate from publication. Obtain explicit approval before pushing public changes, publishing releases, deploying demos or posting on the user's behalf.

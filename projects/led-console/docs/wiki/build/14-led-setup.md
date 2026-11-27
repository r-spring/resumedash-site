# 14. LED setup

**What this chapter does:** sets the LED count, the supply value and the colour order, for each console. The strip stays dark until you save the settings.

**What you need:**

- The strip wired and powered (chapters 5 and 6).
- The number of LEDs on your strip.
- The rating of your supply, in milliamps (chapter 6).
- The colour order of your strip, or a way to test it.

## The settings

| Setting | Limits | Starting value for Engine Bay |
|---|---|---|
| LED count | 1 to 2709 | 565 |
| Supply | 500 to 8000 mA | 5600 mA |
| Colour order | Any order of R, G and B | GRB |

- 2709 is the most LEDs the software accepts. The limit comes from the SPI buffer size.
- The starting values are the project's own strip and supply. Change them to match yours.
- The software plans the strip's brightness against the supply value. It uses 94 percent of that value.

## Steps, for each console

1. Start the console. On its first start, SETUP opens by itself.
2. Enter the number of LEDs on your strip.
3. Enter the supply value, in milliamps.
4. Set the colour order of your strip. The starting order is GRB.
5. Tap SAVE.

Repeat these steps for each console you use. Each console keeps its own settings.

Until you tap SAVE, a console sends only black frames. The strip stays dark.

Two consoles have a LED setup page in the wiki: [Engine Bay](../engine_bay/02-led-setup.md) and [Drawn Light](../drawn_light/02-led-setup.md).

## Check it worked

- After you tap SAVE, the strip is no longer dark.
- If the colours look wrong, check the colour order first.

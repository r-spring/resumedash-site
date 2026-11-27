# 6. Powering the strip

**What this chapter does:** explains how the strip gets its power, what the software expects you to enter, and which parts the project has not settled.

**What you need:** your strip, your supply (chosen with chapter 2), and chapter 3.

## What the project does

- The project powers the strip from an external supply, with power injected along the strip.
- The software plans the strip's brightness against the supply value you enter in SETUP (chapter 14). It keeps the planned draw under 94 percent of that value.
- The planning figure is 60 mA per LED at full white. The software caps each LED at 50 mA.
- The planned draw is an estimate. It is not a measurement of current.
- If the planned draw is over the budget, the software scales the whole frame down. The colours keep their proportions.
- Light Playground uses the older app's figures: a cap of 55 mA per LED, and a ceiling of 7500 mA.

> **Sources disagree.** The current software uses 50 mA per LED and an 8000 mA ceiling for the supply value. The older app, which Light Playground uses, uses 55 mA and 7500 mA. The project does not say which set a builder should use.

## What the project has not settled

> **Not specified by this project.** The supply's voltage, make, model and current rating. The project measured 5.6 A on its Engine Bay strip. The older controller's documentation says 8 A. The project does not say which figure is current. Choose a supply for your own strip, and enter its rating in SETUP. The project's own choice is not documented.

> **Not specified by this project.** Whether the Pi and the strip share one supply, or whether the Pi has its own USB-C supply. The project does not say.

> **Not specified by this project.** Where to inject power along the strip, how many injection points there are, the wire gauge, and any fuses. The project does not say.

> **Not specified by this project.** How the grounds join: the Pi's pin 39, the QuinLED board and the supply's negative terminal. See chapter 5. The project does not say.

## General advice, not this project's design

> **General advice, not this project's design.**
>
> - Power the strip from its own supply, sized for the strip. Do not power a long strip through the Pi.
> - Choose a supply rated for your strip at the brightness you plan to use. The project does not say how much margin to leave.
> - Unplug the supply before you touch any wiring.

## The values SETUP starts with

Engine Bay's SETUP starts with 565 LEDs, 5600 mA, and colour order GRB. These are the project's own strip and supply values. Change them to match yours.

## Check it worked

- You have written down your supply's voltage, its current rating, and where it connects to the strip.
- You have decided whether the Pi shares that supply, and written the decision down.

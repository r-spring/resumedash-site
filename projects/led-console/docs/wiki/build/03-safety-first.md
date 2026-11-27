# 3. Safety first

**What this chapter does:** gives the rules that protect the Pi and the strip. Read it before you power anything, and before you buy the supply.

**What you need:** the parts list from chapter 2. Nothing else.

The pin and power facts below come from the project's documents and code. They were not checked on a built kiosk. Check them against your own parts.

## The power order

1. Turn the strip's power on first. Then power the Pi.
2. When you shut down, stop the Pi first. Then turn the strip's power off last.

Why: data sent into an unpowered strip passes through pixel 1's input protection diode. Each time, it damages the diode a little. The symptom is that pixel 1 glitches, and the glitch gets worse. A new strip shows the same symptom.

> **Not specified by this project.** Whether the power order is enforced by hardware, such as a switch or a relay, or only by habit. The project does not say.

## Pins to keep clear of

The project says never to connect anything to these physical pins:

- Pins 1 and 17 (3.3 V).
- Pins 2 and 4 (5 V).
- Pins 3 and 5 (I2C pull-ups).
- Pins 27 and 28 (HAT EEPROM).

> **Sources disagree.** The project says never to connect pins 2 and 4. It also says the cooling board takes its 5 V from pins 2 and 4 (chapter 7). The project does not say how these fit together. Do not wire anything to these pins. Read the cooling board's own instructions before you fit it.

This guide wires the strip to two pins only: pin 19 for data and pin 39 for ground (chapter 5). The project's older wiring used other pins for the strip. Do not use them.

## Count from pin 1

Count the header from pin 1. Chapter 4 shows you how to find it. The project keeps a pin reference because its header was counted from the wrong end twice.

## What the software protects

- The software plans the strip's brightness so that its estimate stays under 94 percent of the supply value you enter.
- The estimate is not a measurement of current.
- The software protects the supply from being overdrawn. It does not protect the LEDs.
- If the estimate is over the budget, the software scales the whole frame down.

## General advice, not this project's design

> **General advice, not this project's design.** These are common rules for LED strips. The project does not say that it follows them.
>
> - Unplug the supply before you touch any wiring.
> - Power the strip from its own supply, sized for the strip. Do not power a long strip through the Pi.
> - Join the grounds of the Pi, the strip and the supply into one common ground. Chapter 5 has more.

## Check it worked

- You can say the power order from memory: strip on first, strip off last.
- You know that pin 19 and pin 39 are the only pins this guide wires to the strip.

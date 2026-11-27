# 5. Data and ground

**What this chapter does:** connects the two wires from the Pi to the LED strip's chain. The data wire goes on pin 19. The ground wire goes on pin 39.

**What you need:** chapters 3 and 4. The QuinLED board from chapter 2. The strip. The strip's supply (chapter 6). The Pi unplugged from its power supply.

## The two pins

| Wire | Pin on the Pi | What it is |
|---|---|---|
| Data | Physical pin 19 | GPIO 10, the SPI0 MOSI pin |
| Ground | Physical pin 39 | The LED ground |

The project's wiring uses only these two pins for the strip.

## Steps

1. Unplug the Pi from its power supply.
2. Count from pin 1 to pin 19 (chapter 4).
3. Connect the data wire to pin 19.
4. Connect the other end of the data wire to the QuinLED board. The project's board is a QuinLED Dig-Uno. The board sits in the chain between the Pi and the strip.
5. Connect the ground wire to pin 39.
6. Connect the other end of the ground wire to the ground of the chain.

> **Not specified by this project.** The QuinLED board's connection points. The data resistor's value. The wire colours. How the grounds join: pin 39 on the Pi, the QuinLED board, and the supply's negative terminal. Choose and wire these following the Dig-Uno's own documentation for its wiring and settings, and check them before you power anything. The project's own choice is not documented.

> **General advice, not this project's design.** The data signal needs a common ground. The Pi's ground and the strip's ground must be the same ground. Connect them together.

> **Level shifting.** The older controller's documentation calls a level shifter optional but recommended, for 3.3 V to 5 V data. This project's chain uses a QuinLED board for that job.

## What the software does with pin 19

- When a console starts, the software sets pin 19 to its SPI function. The data goes out over SPI at 6.4 MHz.
- When a console stops, it blanks the strip. Then it drives pin 19 low.

## Check it worked

- With the Pi unplugged, you can trace the data wire from pin 19 to the QuinLED board, and the ground wire from pin 39 to the common ground.
- The data wire is on pin 19. It is on no other pin of the Pi.

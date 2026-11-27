# 13. First boot

**What this chapter does:** starts the kiosk for the first time, and tells you what to expect on the screen.

**What you need:**

- A card written in chapter 11, in the Pi.
- The screen connected (chapter 7).
- The strip wired (chapter 5), and its supply ready (chapter 6).
- The Pi's own power supply.

## Steps

1. Turn on the strip's power supply first.
2. Plug the Pi's power supply in.
3. Wait for the screen. The kiosk waits up to 60 seconds for the screen to report that it is connected. Then it starts anyway.
4. Wait for the first console. The first console is Engine Bay.
5. SETUP opens by itself. Set the LED count, the supply and the colour order (chapter 14).
6. Tap SAVE. Until you tap SAVE, the strip stays dark.

Each console asks for its own SETUP once (chapter 14).

## If no screen is connected

If no screen is connected, the console runs without drawing. The LEDs and the remote still work. If you plug in a screen later, the kiosk notices it, and the console restarts on the screen.

## The log

The kiosk writes its log to the system journal. Each console writes a heartbeat line about every 60 seconds.

> **Not scripted yet.** This guide does not give the command for reading the journal.

## Check it worked

- After the first start, SETUP opens on its own.
- The strip stays dark until you tap SAVE.
- After you tap SAVE, the strip is no longer held dark, and Engine Bay is on the screen.

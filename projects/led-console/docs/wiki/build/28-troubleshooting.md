# 28. Troubleshooting

**What this chapter does:** lists the faults that the project's documentation describes, and what to check for each one.

**What you need:** the kiosk, and a way to see it: its screen, or an SSH login.

## The screen stays blank

- The kiosk waits up to 60 seconds for a screen. Then it starts anyway.
- With no screen connected, the console does not draw. The LEDs and the remote still work.
- Check the HDMI cable and its socket. The project says the screen is on the connector the kernel calls HDMI-A-2. The project does not say which of the Pi's two micro-HDMI sockets that is (chapter 7).

> **Not scripted yet.** The project describes a recovery command that puts a test pattern on a blank screen. This guide does not give it.

## The touch stops, or drops off

- The touch screen can drop off the USB hub it sits on. The project describes the recovery as a USB unbind and bind.

> **Not scripted yet.** This guide does not give those commands.

- Check whether the touch cable goes through a hub, and whether a powered hub is needed. The project does not settle this (chapter 7).

## The strip stays dark

- On the first start, the strip stays dark until you tap SAVE in SETUP (chapter 14).
- Until a console's settings are saved, the console sends only black frames.
- Check that the strip's power is on, and that it was turned on before the Pi (chapter 3).

## A console will not start, because of the SPI buffer

- The software refuses to start if the SPI buffer is smaller than one frame.
- The image sets the buffer size, `spidev.bufsiz=65536`, on the kernel command line (chapter 10). Keep that setting if you change the boot settings.

## Pixel 1 of the strip glitches

- Data reached the strip while its power was off. Each time, that damages pixel 1 a little, and the symptom gets worse.
- Follow the power order in chapter 3. A new strip shows the same symptom if it is powered in the wrong order.

## The picture is dimmer than you set

- The power governor scales the whole frame down when its planned draw is over the budget. The budget is 94 percent of the supply value in SETUP. Check that value (chapter 14).
- The governor's figures are estimates, not measurements (chapter 6).

## A console keeps restarting

- If a console crashes, the launcher restarts it after a short wait. The waits are 1, 2, 5, 10 and then 30 seconds. They are counted within a two-minute window.

## Light Playground does not start

- See chapter 23. The console needs the older app's files, and a card made in chapter 10 does not have them.

## Check it worked

- After each fix, the kiosk shows its screen again.
- The strip responds to a control on the console you are using.

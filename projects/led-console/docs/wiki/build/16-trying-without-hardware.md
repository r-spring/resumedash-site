# 16. Trying it without hardware

**What this chapter does:** runs the kiosk on a PC, with no Pi, screen or LEDs. The emulator shows the screen and the strip in two windows.

**What you need:**

- A PC with Python 3.
- The project's files, in a folder on the PC.
- A Python virtual environment called `.venv`, with pygame in it (step 2).

## Steps

1. Open a terminal in the project's folder.
2. Make the `.venv` virtual environment, and install the project's packages in it.

> **Not scripted yet.** The emulator's documentation does not say how to make the `.venv`. It says that a system Python has no pygame, so the `.venv` must have pygame in it. Installing the packages from `requirements.txt` with pip is the likely method. That is inferred, not written down.

3. Start the emulator:

```
.venv/bin/python tools/pikiosk_emu/run.py                      # this checkout
```

The emulator opens these windows and services:

- A window 1920 by 720 pixels, for the kiosk. Your mouse acts as one finger.
- A second window that shows the LED strip. It decodes the same bytes the Pi would send to the strip.
- The web remote, on port 8081 (chapter 27).

The emulator replaces the system commands for Wi-Fi, Bluetooth, audio and services with fakes. It logs what they were asked to do, to `/var/tmp/pikiosk-emu/fake-calls.log`.

4. To start with no saved settings, like a new card, run the emulator with `--fresh`:

```
.venv/bin/python tools/pikiosk_emu/run.py --fresh              # forget state, like a new image
```

The emulator does not show everything. Its timing is not the Pi's timing. The project says to measure the frame rate on the device. It also has one touch point only.

## A plain desktop run

You can also run the launcher on a desktop, with no hardware. Start it from the project's folder:

```
cd multi_console && python3 launcher.py --no-hardware --windowed
```

Desktop runs never open the SPI bus.

> **Not scripted yet.** The project does not say how to install pygame for `python3` on a PC.

## Check it worked

- The kiosk window opens at 1920 by 720 pixels, and shows a console.
- The LED strip window opens.
- You can use your mouse as a finger to touch the screen.

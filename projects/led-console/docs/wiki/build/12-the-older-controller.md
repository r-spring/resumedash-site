# 12. The older controller

**What this chapter does:** describes the older install route. It installs the older LED Controller app only, which the project keeps in its `src/` folder. It does not install the seven consoles.

Use this route only if you want the older app. The current kiosk uses the card image from chapter 10.

**What you need:** a Raspberry Pi, a card that you flash by hand, a PC that can log in to the Pi over SSH, and a copy of the project's files.

## Steps

1. Flash Raspberry Pi OS Lite Trixie onto the card, with rpi-imager.

Trixie images use cloud-init. The settings go in `user-data` and `network-config` on the boot partition, not in `firstrun.sh`.

> **Not scripted yet.** The project does not say what to put in `user-data` and `network-config`.

2. Start the Pi, and let it finish starting.
3. Copy the project's files to the Pi.

> **Not scripted yet.** The project does not say how to copy the files to the Pi.

4. Log in to the Pi from your PC:

```
ssh pikiosk
```

> **Not scripted yet.** The project does not say how to set up the name `pikiosk` on your PC.

5. Go to the project's folder on the Pi:

```
cd ~/led-controller
```

6. Run the install in dry-run mode, and read every change it lists:

```
sudo ./install.sh --dry-run     # eyeball every change
```

7. Run the install:

```
sudo LED_CTRL_FORCE_KIOSK=1 ./install.sh --root --kiosk
```

8. Reboot the Pi:

```
sudo reboot
```

## What the install does

- It installs these packages with apt:

```
python3 python3-dev python3-pip python3-venv python3-numpy python3-pygame python3-spidev build-essential swig scons git fonts-dejavu libsdl2-2.0-0 libsdl2-image-2.0-0 libsdl2-ttf-2.0-0 libfreetype6 libjpeg62-turbo libportmidi0 libegl1 libgles2
```

- It installs the Python requirements with this command:

```
python3 -m pip install --break-system-packages -r requirements.txt
```

- It sets the boot options `dtparam=audio=off`, `dtparam=spi=on`, `gpu_mem=64` and `disable_splash=1`. It adds these words to the kernel command line: `quiet logo.nologo vt.global_cursor_default=0 consoleblank=0 spidev.bufsiz=65536`.
- It adds the login user to the groups `gpio`, `video`, `render` and `input`.
- It installs the older app's system services.

## Updating this route

To update the older app, run this on the Pi, in the project's folder:

```
git pull && sudo systemctl restart led-controller
```

## The screen size: a step the install does not do

The older app's screen size comes from a systemd drop-in file called `20-screen.conf`. Its content is:

```
ExecStart=/usr/bin/python3 -m src.main --screen 1920x720
```

> **Not scripted yet.** The install does not write this file. This guide does not say where to put it. Check the picture after the reboot. If the screen size is wrong, this file is the step that is missing.

The older app also has its own image script, `image/build-flash-image.sh`. This guide does not cover it.

## Check it worked

- After the reboot, the older app starts on the screen.
- If the picture is the wrong size, the missing drop-in file in the last section is the likely cause. That is an inference, not a documented fact.

# 8. Optional inputs

**What this chapter does:** adds the optional controls: a USB joystick for Helm Desk, Bluetooth game pads, and a Bluetooth speaker.

**What you need:** the kiosk running (chapter 13). A free USB port for the joystick. The Pi's built-in Bluetooth, for the pads and the speaker.

## The joystick

The Logitech Extreme 3D Pro is a USB joystick. Helm Desk uses it. You can plug it in while the kiosk is running. The code says any other joystick also works, through pygame.

1. Plug the joystick into a USB port on the Pi.
2. Open Helm Desk (chapter 21).

## Bluetooth pads and speaker

The Pi has a built-in Bluetooth adapter. The System menu's Bluetooth screen can connect a speaker and two controllers at once. The games in the System menu use 8BitDo Zero 2 pads.

1. Open the Bluetooth screen in the System menu (chapter 25).
2. Connect the speaker or the pads from that screen.

## Sound

The consoles run with a dummy audio driver. The System menu's volume and the games use PipeWire, with Bluetooth audio.

> **Sources disagree.** One part of the project says the bench panel has no audio output. Another part says game audio goes out over HDMI, to the screen. The project does not settle how sound reaches a speaker.

> **Not specified by this project.** Whether these optional parts belong on the parts list (chapter 2). The project does not say.

## Check it worked

- With the kiosk running, plug in the joystick. Open Helm Desk. The joystick is ready to use.
- After you connect a Bluetooth speaker or pad, it works from the console or the System menu.

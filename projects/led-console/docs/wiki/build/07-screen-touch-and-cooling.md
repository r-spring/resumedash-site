# 7. Screen, touch and cooling

**What this chapter does:** connects the touch screen, with its picture on HDMI and its touch on USB. It also fits the cooling board onto the Pi's header.

**What you need:** the Pi, unplugged. The screen with its HDMI cable and USB cable. The cooling board. Chapter 4, to find pin 1.

## The picture: HDMI

1. Plug the screen's HDMI cable into one of the Pi's two micro-HDMI sockets.

The image sets the screen mode to 1920 by 720 at 60 Hz, on the connector the kernel calls HDMI-A-2.

> **Not specified by this project.** Which of the Pi's two micro-HDMI sockets is HDMI-A-2. The project does not say. One way to find out is to try each socket, and see which one shows the picture. The project's own choice is not documented.

## The touch: USB

2. Plug the screen's USB touch cable into the Pi. The box below says what the project has not settled about hubs.

> **Not specified by this project.** Whether the touch cable goes straight to the Pi or through a hub, and whether a powered hub is needed. The project reports that the touch once dropped off its hub. The project does not settle this. See chapter 28.
>
> **Not specified by this project.** Whether the screen takes its power from the Pi's USB port or from a power supply of its own. The project does not say.

## The cooling board

The cooling board has a 2 by 6 connector. It plugs onto the Pi's header, over pins 1 to 12. It takes its 5 V from pins 2 and 4. Its switch has on, off and PWM positions. The project runs the switch in the on position. Nothing drives the PWM signal.

3. Check that no wire is on pins 1 to 12.
4. Fit the cooling board's 2 by 6 connector over pins 1 to 12.
5. Set the cooling board's switch to on.

> **Sources disagree.** The project says never to connect pins 2 and 4 (chapter 3). It also says the cooling board takes its 5 V from them. The project does not explain how these fit together. Read the cooling board's own instructions before you fit it.

> **Not specified by this project.** The cooling board's make and model, and the case. The project does not name them. The project's own choice is not documented.

## Check it worked

- Pin 19 and pin 39 are not under the cooling board's connector. The connector covers pins 1 to 12 only.
- After the Pi starts (chapter 13), the picture appears on the screen. If it does not, see chapter 28.

# 2. Parts list

**What this chapter does:** lists the parts for the build. Where the project has not chosen a part, the page says so, and you make the choice.

**What you need:** a notebook or a list. Read chapters 3 and 6 before you buy the strip and the supply.

## Parts you need

1. **A Raspberry Pi 4 Model B with 4 GB of RAM.** The project's board is revision 1.2.
2. **A microSD card.** The project's card was 64 GB. The project gives no minimum size.
3. **A 10.3-inch touch screen, 1920 by 720 pixels.** It needs HDMI for the picture and USB for the touch.

> **Not specified by this project.** The screen's make and model. Choose a screen with those specifications. The project describes two possible screens, and does not say which one a builder should buy. The project's own choice is not documented.
>
> **Sources disagree.** The touch controller is named two ways. One part of the project calls it a USB "wch.cn TouchScreen". Other parts call it an "ILITEK Multi-Touch-V3000". Check which controller your screen has before you plug it in.

4. **A WS2812B addressable LED strip.** The code also names WS2811 strips.

> **Not specified by this project.** The strip's length, its LEDs per metre, its voltage and its rating. The project's default count of 565 LEDs is for its own strip, so count the LEDs on your strip. The project's power note refers to 5 V, but the project does not give the strip's voltage. Check the voltage before you buy a supply. The project's own choice is not documented.

5. **A flexible silicone diffuser tube.** The project's strip sits in one, bent into shapes.

> **Not specified by this project.** The tube's make and model. The project's own choice is not documented.

6. **A QuinLED board.** The project's board is a QuinLED Dig-Uno. It does the level shift and the data resistor for the strip's data line.

> **Not specified by this project.** The value of the data resistor. The project does not name it. Choose it to suit your strip's data input and voltage, and follow the Dig-Uno's own documentation. The project's own choice is not documented.

7. **A power supply for the strip.** The project measured 5.6 A on its Engine Bay strip. The older controller's documentation says 8 A.

> **Not specified by this project.** The supply's voltage, make, model and current rating. The project does not say which current figure is correct. Choose a supply for your own strip. Chapter 6 explains more. The project's own choice is not documented.

8. **A cooling board.** It plugs onto the Pi's header, over pins 1 to 12. See chapter 7.

> **Not specified by this project.** The cooling board's make and model. The project's own choice is not documented.

9. **Wires and connectors.** They join the Pi, the QuinLED board and the strip.

> **Not specified by this project.** The connector type (for example JST, screw terminals or soldered joints) and the wire gauge. The project does not say. The project's own choice is not documented.

10. **An enclosure** to hold the Pi, the screen and the electronics.

> **Not specified by this project.** The enclosure. The project does not describe one. The project's own choice is not documented.

11. **A power supply for the Pi.** The Pi takes USB-C power.

> **Not specified by this project.** The Pi's power supply and its rating. Choose one rated for the Pi 4. The project's own choice is not documented.

12. **Computers.** You need a Linux PC to build the card image (chapter 10). You need a Windows PC to run the flashing script (chapter 11). For updates (chapter 26) and the optional web remote (chapter 27), you need a PC or a laptop.

## Optional parts

- **A Logitech Extreme 3D Pro joystick (USB).** Helm Desk uses it. The code says other joysticks also work, through pygame.
- **8BitDo Zero 2 Bluetooth game pads.** The games in the System menu use them. The project describes two pads.
- **A Bluetooth speaker.** The System menu's Bluetooth screen can connect one, with two controllers at once.

> **Not specified by this project.** Whether these optional parts belong on the parts list. The project does not say.

## Check it worked

- Every part on the list has a choice you have made, or a note that the project did not choose it.
- You have read chapters 3 and 6 before you bought the strip and the supply.

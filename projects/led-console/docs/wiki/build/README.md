# Build the LED kiosk

This tutorial shows you how to build an LED Console kiosk. It is a Raspberry Pi 4 with a 1920 by 720 touch screen and an addressable LED strip, which the Pi drives. Read chapter 3 before you wire anything.

The hardware facts in these pages come from the project's own documents and code. They were not checked on a built kiosk for this guide. Check them against your own parts before you power anything.

The project does not settle every part of the build. The pages use these labels to show this:

- **Not specified by this project.** The project has not chosen this. You choose it. The box says what to decide. It gives no values.
- **Sources disagree.** The project's documentation says two different things. Check before you act.
- **General advice, not this project's design.** Common practice for LED strips. The project does not say that it does this.
- **Not scripted yet.** A step the project does not give as a working command or script.
- **Inferred, not written down.** A step the build scripts imply, but the project does not state as an instruction.

Commands are copied exactly from the project's install instructions.

## Contents

### Part 1. What you are building

- [1. The kiosk in one page](01-the-kiosk-in-one-page.md): what the kiosk is, what it is made of, and how it behaves.
- [2. Parts list](02-parts-list.md): what to buy, and which parts are still open.
- [3. Safety first](03-safety-first.md): the power order, the pins to keep clear of, and what the software protects.

### Part 2. Wiring

- [4. Finding pin 1](04-finding-pin-1.md): how to find pin 1 on the Pi 4 header.
- [5. Data and ground](05-data-and-ground.md): the two wires to the strip, on pin 19 and pin 39.
- [6. Powering the strip](06-powering-the-strip.md): the strip's supply, and what the project has not settled.
- [7. Screen, touch and cooling](07-screen-touch-and-cooling.md): HDMI, USB touch and the cooling board.
- [8. Optional inputs](08-optional-inputs.md): a joystick, Bluetooth game pads and a speaker.

### Part 3. Software onto the card

- [9. How the software is laid out](09-how-the-software-is-laid-out.md): the parts of the software and where they live.
- [10. Building the card image](10-building-the-card-image.md): the build script, its settings and its boot test.
- [11. Flashing the card](11-flashing-the-card.md): the Windows script that writes the image, and its checks.
- [12. The older controller](12-the-older-controller.md): the older install route, which installs only the older app.

### Part 4. First power-on

- [13. First boot](13-first-boot.md): what happens when the kiosk starts.
- [14. LED setup](14-led-setup.md): the LED count, supply and colour order, set once for each console.
- [15. Flipping the screen](15-flipping-the-screen.md): turn the picture around from the picker.
- [16. Trying it without hardware](16-trying-without-hardware.md): run the kiosk on a PC with the emulator.

### Part 5. Using the kiosk

- [17. Choosing a console](17-choosing-a-console.md): the picker, and where its wiki page is.
- [18. Engine Bay](18-engine-bay.md): a photographic control panel for the light.
- [19. Studio](19-studio.md): a timeline light desk.
- [20. Drawn Light](20-drawn-light.md): draw on a grid, and the strip follows.
- [21. Helm Desk](21-helm-desk.md): a starship bridge of levers, dials and jacks.
- [22. Gestural](22-gestural.md): a looper for finger gestures.
- [23. Light Playground](23-light-playground.md): draw straight onto the strip. Needs files the image does not install.
- [24. Little Painter](24-little-painter.md): drawing and colouring on the screen only.
- [25. System menu](25-system-menu.md): Wi-Fi, Bluetooth, LEDs, volume, games and power.

### Part 6. Keeping it running

- [26. Updating over SSH](26-updating-over-ssh.md): send new code to a kiosk that is running.
- [27. The web remote](27-the-web-remote.md): an optional remote control, off until you start it.
- [28. Troubleshooting](28-troubleshooting.md): the faults the project's documentation describes.

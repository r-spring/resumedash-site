# 9. How the software is laid out

**What this chapter does:** shows the parts of the kiosk's software, and where they live on the Pi.

**What you need:** the project's files on your build PC. You get them in chapter 10. Nothing to run here.

## The big picture

- The Pi runs a service called `multi_console`. It starts a launcher.
- The launcher runs one console at a time, as its own program. Switching consoles hands over from one program to the next.
- Each console is one folder under `multi_console/programs/`. The folder for Little Painter is `little_painter`.
- The picker (the screen titled CONSOLES) and the System menu are screens, not consoles.
- Code that more than one console uses is in `multi_console/multi/`. It holds the LED driver, the power governor, the settings code and the screen flip.
- The older app's code is in `src/`. The image does not install it. Light Playground runs it (chapter 23).

## How a console drives the strip

- Each console drives the strip itself. There is no separate LED program.
- A console has two threads. The main thread handles touch, draws the screen and prepares each frame. A second thread, the LED worker, sends frames to the strip.
- Only the newest frame is kept. If the worker is busy, an older frame is dropped.
- The data goes over SPI, on bus 0, mode 0, at 6.4 MHz. Each frame goes out as one transfer.
- Frames that match the last one sent are not sent again.
- The software accepts up to 2709 LEDs. The limit comes from the SPI buffer size (chapter 28).
- When a console stops, it saves its settings and blanks the strip. It drives the data pin low. The launcher then sends one more black frame, so nothing stays lit.

## Where things live on the kiosk

- The kiosk's software is in `/opt/multi_console`.
- Settings and saved work are in `/home/fireplace/.config/multi_console/`. The kiosk's login user is `fireplace`.
- Each console reads only its own folder inside that folder.
- The console you pick in the picker becomes the one that starts at boot. The launcher keeps that choice in a file called `launcher.json`.
- Settings are stored as JSON. A save goes to a temporary file first, is flushed to disk, and then replaces the old file.
- Logs go to the system journal. Each console writes a heartbeat line about every 60 seconds. The journal is kept across restarts and capped at 200M.

## Things to know

- Light Playground needs the older app's files. The image does not install them. Chapter 23 explains.
- Studio falls back to a simpler noise pattern when the opensimplex package is missing. The image does not install opensimplex.
- The kiosk uses Python 3.13, which is what Trixie ships. It uses the system's `python3`.
- The requirements file includes these packages: pygame 2.5.2 or newer, below version 3.0; numpy 1.26 or newer; opensimplex 0.4.5 or newer; spidev 3.6 or newer, on the Pi. It lists a few more, for tests and for the legacy app.
- The web remote is optional and off by default (chapter 27).
- The emulator runs this software on a PC (chapter 16).

## Check it worked

- You can find the `multi_console/programs/` folder and see one folder for each console.
- You can name the seven consoles, and say which two screens (the picker and the System menu) are not consoles.

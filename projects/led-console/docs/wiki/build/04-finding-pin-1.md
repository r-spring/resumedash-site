# 4. Finding pin 1

**What this chapter does:** shows you where pin 1 is on the Pi 4's 40-pin header. Every pin number in this guide counts from pin 1.

**What you need:** the Pi 4, with its power cable unplugged.

## Steps

1. Look at the Pi's 40-pin header. It is the row of pins along one edge of the board.
2. Find the end of the header that is farthest from the Ethernet port. That end is nearest the USB-C, micro-HDMI and microSD ports.
3. At that end, look for the cut corner in the printed outline. The project marks this end with a chamfer, and with the label J8 on the silkscreen.
4. Turn the board over. Look at the solder pad under that end. Pin 1's pad is square.

> **Warning.** Counting from the wrong end gives you the wrong pin. The project made this mistake twice, which is why it keeps a pin reference.

## Check it worked

- You can point to the end of the header that is nearest the USB-C, micro-HDMI and microSD ports, and say that it is the end where pin 1 is.
- You can find the square pad on the underside at that end, and the cut corner on the top at the same end.

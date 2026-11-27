# 23. Light Playground

**What this chapter does:** says what Light Playground is. It also says what the console needs that the card image does not give you.

**What you need:** the kiosk running, LED setup done (chapter 14), and a card that has the older app's files (see the next section).

## What it is

Light Playground lets you draw straight onto the strip, add effects, and set up the strip's shape. It is made to be simple.

- The web remote shows this console as unavailable (chapter 27).

## The older app's files

Light Playground runs the older app's code. That code is in the project's `src/` folder. The console looks for it at the project's root, if the root has `src/main.py`. On the kiosk, it looks at `/opt/led-controller` instead.

> **Not scripted yet.** The image build copies only the kiosk's own folders. It does not copy `src/`. The project's own step for adding the older app copies it from a backup of an earlier card, which most builders do not have. This guide does not say how to get the older app's files onto a card made in chapter 10.

Until that is written, expect Light Playground not to start on a card made in chapter 10.

## Where its pages are

- [Light Playground section of the wiki](../playground/README.md).

## Check it worked

- If Light Playground starts, draw on the strip. The strip shows your drawing.
- If it does not start on a card made in chapter 10, the missing files above are the reason. This guide has no fix for it yet.

# 11. Flashing the card

**What this chapter does:** writes the image from chapter 10 onto the microSD card. The project's script for this runs on Windows. It checks the image before it writes, and it reads the card back after it writes.

**What you need:**

- A Windows PC, with administrator rights.
- PowerShell, which runs the script.
- A microSD card and a card reader.
- `multi_console-pi4.img` and `build-report.json`, from chapter 10.

## Step 1. Check the build report

1. Open `build-report.json` in a text editor.
2. Find the boot test result. It must show a pass.

The script refuses an image whose report does not show a passed boot test. It accepts such an image only if you pass `-AllowUntested`. The project does not say when that is safe.

## Step 2. Put the card in the reader

1. Put the microSD card in the card reader.
2. Plug the card reader into the PC.

> **Not scripted yet.** The project does not say how to find the disk number of the card, or which value to give for each check. See step 3.

> **General advice, not this project's design.** Before you run the script, make sure the disk number is the card, and not a disk you need. Writing to the wrong disk erases it.

## Step 3. Run the script

1. Open PowerShell as administrator.
2. Use the script at `multi_console/image/flash-sd.ps1`.

The script takes these parameters:

- `-Image`
- `-DiskNumber`
- `-ExpectedSize`
- `-ExpectedModel`
- `-ExpectedHash`
- `-Log`

> **Not scripted yet.** The project does not give the command line, or the values for these parameters. This guide does not give them.

The script does three things when it runs. It checks the image report, as step 1 describes. It writes the first 4 MB of the image last. After writing, it reads every byte back.

> **Not scripted yet for Linux or macOS.** The project has no flashing step for those systems. This guide does not say which tool to use.

## Check it worked

- The script finishes its read-back without reporting an error.
- If it reports an error, do not put the card in the Pi. Run the script again.

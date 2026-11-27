# 10. Building the card image

**What this chapter does:** builds a complete image for the kiosk's microSD card. You run one script on a Linux PC. The build writes an image file. It never writes to a card.

**What you need:**

- A Linux PC, with root access (`sudo`).
- The official Raspberry Pi OS Lite image, the Trixie release, as a `.xz` file (step 2).
- A secrets folder with at least an SSH public key in it (step 3).
- The project's files, on the PC.
- Room on the disk. By default the build adds 3 GB to the image.
- About 10 minutes for the boot test at the end.

## Step 1. Install the build tools

The build script needs some tools. The project does not give one complete list.

- The script needs `qemu-user-static`. It says so if the package is missing.
- For the boot test, the script needs `qemu-system-aarch64`. Its message says:

```
apt install qemu-system-arm
```

- The script also calls these tools. This list is inferred from the commands the script runs. The project does not give it as an instruction: `xz`, `truncate`, `parted`, `losetup`, `e2fsck`, `resize2fs`, `mount`, `tar`, `python3`, `git`, `sha256sum`, `systemctl`.

> **Not scripted yet.** The full package list for a plain Linux PC. The project says this build was run in WSL (Linux inside Windows). This guide does not confirm a plain Linux setup.

## Step 2. Get the official image

1. Download the official Raspberry Pi OS Lite image. It must be the Trixie release. The script stops on any other release.
2. Save the file as a `.xz` archive. By default, the script looks for it at `/var/tmp/pikiosk-image-build/raspios.img.xz`.

> **Not scripted yet.** The project does not give the download address, the exact file name, or a checksum for this image. Find the address yourself, and check the file against any checksum the download gives.

## Step 3. Make the secrets folder

The script reads its secret files from one folder. By default, that is `/var/tmp/multi_console-secrets`. The folder must hold at least `authorized_keys`. The script can use these four files:

- `authorized_keys` (required). SSH public keys for the kiosk user, `fireplace`. Password login is off, so this key is how you log in. Put your own public key here.
- `fireplace.hash` (optional). A password hash for `fireplace`. The script refuses a hash that does not start with `$`.
- `wifi.json` (optional). A JSON list of `{"ssid": ..., "psk": ...}` entries, one for each Wi-Fi network. Put your own network name and password in it. Without this file, the kiosk uses only ethernet.
- `host_keys/ssh_host_*_key(.pub)` (optional). These keep an SSH host identity from an earlier card.

The project has a script that writes these files from a backup of an earlier card. Its command is:

```
sudo python3 image/stage-secrets.py <card backup folder>
```

> **Not scripted yet.** That script needs a backup of an earlier card, which most builders do not have. This guide does not say how to write the four files by hand, or how to make the password hash.

> **General advice, not this project's design.** Keep the folder private. The project's script writes these files so that only one account can read them. Keep them that way by hand.

## Step 4. Choose your settings

The script reads these settings from its environment. Each one has a default.

- `BUILD`: the folder for the build's files. Default `/var/tmp/multi_console-build`.
- `XZ`: the Raspberry Pi OS image file. Default `/var/tmp/pikiosk-image-build/raspios.img.xz`.
- `SECRETS`: the secrets folder. Default `/var/tmp/multi_console-secrets`.
- `GROW`: how much the build adds to the image. Default `3G`.
- `HOSTNAME_PI`: the Pi's host name. Default `pikiosk`.
- `WIFI_COUNTRY`: the Wi-Fi country code. Default `CA`.
- `SKIP_BOOT_TEST=1`: skips the boot test (step 5).

> **General advice, not this project's design.** Set `WIFI_COUNTRY` to the country where the kiosk will run.

The kiosk user `fireplace`, the SSH port 22222, the country default and the passwordless sudo for `fireplace` are fixed in the script. Some builders will want to change them. The project does not say how.

## Step 5. Run the build

1. Open a terminal in the `multi_console` folder of the project.

> **Inferred, not written down.** The build's paths are relative to the `multi_console` folder, so the build is run from there. The project does not state this as an instruction.

2. Run the build:

```
sudo bash image/build-image.sh
```

3. Wait for the build to finish. It runs nine steps, and then the boot test.

The script stops unless it runs as root.

### What the build does

1. Unpacks the Raspberry Pi OS image, makes room in it, and grows its root partition.
2. Copies the kiosk's programs and art into the image. It writes `image-manifest.json`, which records the project's commit and whether the files had uncommitted changes.
3. Sets the boot settings (below).
4. Installs the Python packages (below), inside an emulated copy of the system.
5. Runs a short test of Engine Bay and Gestural inside the image.
6. Renames the default user to `fireplace`. It installs your SSH key and your password hash, if you gave one. It gives `fireplace` passwordless sudo.
7. Sets the host name, the SSH settings, and the Wi-Fi networks from `wifi.json`.
8. Turns on the kiosk service, and turns off a few startup services. These include the login prompt on the screen's console (tty1). The remote service is installed, but not turned on.
9. Checks the file system, and writes a checksum.

### The boot settings

The build adds these lines to the Pi's boot settings file, `/boot/firmware/config.txt`:

```
# multi console: SPI for the strip, a steady core clock so the SPI bit timing
# holds, no audio, no rainbow splash.
dtparam=audio=off
dtparam=spi=on
core_freq_min=500
gpu_mem=64
disable_splash=1
dtoverlay=ramoops-pi4
```

It also adds these words to `/boot/firmware/cmdline.txt`, if they are missing:

```
quiet logo.nologo vt.global_cursor_default=0 consoleblank=0 cfg80211.ieee80211_regdom=$WIFI_COUNTRY spidev.bufsiz=65536 video=HDMI-A-2:1920x720@60
```

The `$WIFI_COUNTRY` part takes the value you chose in step 4. In plain words:

- `dtparam=spi=on` turns on SPI, the bus that drives the strip.
- `spidev.bufsiz=65536` sets the size of the SPI buffer.
- `core_freq_min=500` keeps the core clock steady, so the SPI timing holds.
- `dtparam=audio=off` turns off the on-board audio.
- `video=HDMI-A-2:1920x720@60` sets the screen mode (chapter 7).
- `dtoverlay=ramoops-pi4` turns on a kernel crash log.

### The packages

The build installs these packages inside the image:

```
apt-get install -y -q --no-install-recommends python3-pygame python3-numpy python3-spidev libegl1 libgles2 fonts-dejavu-core
```

The build does not install opensimplex. Chapter 9 says what that changes.

### The SSH settings

The SSH settings the build writes include these lines. The file also sets the address the SSH server listens on, and it allows only one user to log in. This guide leaves those two lines out of the block, and describes them in words.

```
Port 22222
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
PermitRootLogin no
```

Only the kiosk user, `fireplace`, can log in over SSH. Password login is off. You log in with your key, on port 22222.

### The boot test

The build then boots a copy of the image in QEMU, an emulator. The test uses QEMU's Pi 3 board, because the QEMU version the project uses has no Pi 4 board. The test takes about 10 minutes. If the test fails, the build stops. Do not flash the image.

### What the build writes

- `multi_console-pi4.img`: the image, in the build folder.
- `build-report.json`: the build report, which includes the boot test result.

> **Inferred, not written down.** The build copies the files as they are on disk, including any uncommitted changes. It does not copy a commit. Build from a clean copy of the project.

## Check it worked

- The build finishes. The image file and the report are in the build folder.
- `build-report.json` shows a passed boot test. If it does not, do not flash the image. Chapter 11 explains what the flashing script does with it.

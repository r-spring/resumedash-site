# 27. The web remote

**What this chapter does:** turns on the optional web remote. You can then control the kiosk from a laptop, or from a phone on the same local network.

**What you need:**

- SSH access to the kiosk.
- A laptop with Python 3.11 or newer.
- For a phone: the phone on the same local network as the laptop.

## What the remote is

- The remote is off by default. It does not start at boot.
- The gateway runs on the kiosk. It listens only on the kiosk itself.
- The laptop runs a bridge. The bridge serves the remote page on the laptop, and sends commands over your SSH login. The remote's secret token stays on the kiosk, so it is not sent across the network.
- Four consoles have a remote page: Helm Desk, Engine Bay, Studio and Gestural. Light Playground and Drawn Light show as unavailable.

## Steps

1. Log in to the kiosk over SSH. Start the gateway:

```
sudo systemctl start multi_console-remote
```

2. On the laptop, from the project's folder, start the bridge:

```
python3 multi_console/remote/bridge.py --host pikiosk
```

Or use the helper script:

```
bash multi_console/remote/connect.sh
```

3. In a browser on the laptop, open the remote page. The bridge serves it on port 8091.

4. For a phone, add `--phone` to the bridge command in step 2.

> **Inferred, not written down.** The project says `--phone` adds a pairing code for a phone on the local network. It does not show the full command with `--phone` in it.

The pairing code is valid for 10 minutes, and it allows 5 tries.

## More detail

- The remote is not started at boot. After the kiosk restarts, start the gateway again.
- The remote's token file is on the kiosk, and only the kiosk user can read it.
- A newer connection replaces an older one.

## Check it worked

- The remote page opens in the browser, on the laptop.
- The page shows the console that is running on the kiosk.

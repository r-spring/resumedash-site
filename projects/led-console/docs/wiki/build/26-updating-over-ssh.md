# 26. Updating over SSH

**What this chapter does:** sends a new version of the kiosk's code to a kiosk that is already running, and restarts it.

**What you need:**

- A PC with the project's files in a git checkout. The update script checks for uncommitted changes.
- SSH access to the kiosk, with your key (chapter 10).
- An SSH alias that the update script can find (see the box below).
- The kiosk user `fireplace`, with the passwordless sudo that the image sets up.

## Steps

1. Commit your changes in the `multi_console` folder. The script refuses uncommitted changes under `multi_console/`, unless `ALLOW_DIRTY=1` is set.
2. Run a dry run. It tests the new code on the kiosk, and installs nothing:

```
bash multi_console/deploy/deploy.sh dry       # tests the new package on the Pi, installs nothing
```

3. Run the real update:

```
bash multi_console/deploy/deploy.sh deploy    # the real update
```

The update does these things, in order:

- It smoke-tests every console on the kiosk.
- It backs up the current code to `/opt/multi_console.bak-<TS>` on the kiosk.
- It installs the new code.
- It waits for the kiosk to be idle. The wait limit is `IDLE_GIVEUP_MIN=15`.
- It restarts the kiosk, and checks it.

The Engine Bay art is not part of the update. It arrives only with a new card image. The `assets` command copies the Helm Desk images.

## Going back

If the update goes wrong, you can roll back to a backup.

> **Inferred, not written down.** The script lists a `rollback <TS>` command. The full line, `bash multi_console/deploy/deploy.sh rollback <TS>`, is inferred from the other two lines. `<TS>` is most likely the timestamp in the backup folder's name. The project does not state this.

The script also has these commands: `build`, `idle`, `list`, `restart <TS>`, `log <TS>` and `assets`. This guide does not describe their output.

To install single files from a commit, without restarting the kiosk, use this:

```
bash multi_console/deploy/hand_install.sh <commit> <path>...
```

> **Not scripted yet.** The SSH alias. The update script finds the kiosk through an SSH alias named `pikiosk`, or through the host named in the `SSH_HOST` setting. The alias must use port 22222 and the user `fireplace`. This guide does not say how to set up the alias.

## Check it worked

- After the update, the kiosk restarts, and its screen comes back.
- If it does not, roll back to the backup (see above).

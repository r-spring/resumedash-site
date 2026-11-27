# Studio 15: Leaving, saving, limits and messages

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 15a Leaving Studio | [15a-leaving.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-15a-leaving.mp4) | 1:29 | [srt](../../videos/studio/15a-leaving.srt) | [md](../../videos/studio/15a-leaving.md) |
| 15b Automatic saving and power cuts | [15b-saving.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-15b-saving.mp4) | 1:53 | [srt](../../videos/studio/15b-saving.srt) | [md](../../videos/studio/15b-saving.md) |
| 15c Limits: show length and lanes | [15c-limits-length-lanes.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-15c-limits-length-lanes.mp4) | 1:59 | [srt](../../videos/studio/15c-limits-length-lanes.srt) | [md](../../videos/studio/15c-limits-length-lanes.md) |
| 15d Limits: blocks and shows | [15d-limits-blocks-shows.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-15d-limits-blocks-shows.mp4) | 1:10 | [srt](../../videos/studio/15d-limits-blocks-shows.srt) | [md](../../videos/studio/15d-limits-blocks-shows.md) |

How to leave Studio (the CONSOLES button and the system-menu corner code), how Studio saves your work by itself and what survives a power cut or restart, the desk's limits, and every short message (toast) Studio shows when it refuses something.

## Steps

### 15a Leaving Studio
1. Tap the Fire block.
2. Tap Plasma.
3. Tap DONE. A change to keep: Plasma is on the left, where Fire was.
4. CONSOLES (top right) leaves Studio and opens the list of consoles, to run another program. It acts on release, and only if the finger is still on it. Press it, slide off and let go: nothing happens. A stray swipe never leaves Studio.
5. The top-left square of the screen, around the STUDIO label (220 x 220 pixels, about 27 mm), belongs to the system menu; nothing in it is a Studio control. Four quick taps in it open the menu: each tap at most 1.5 s after the one before, all four within 5 s.
6. Tap the corner square three times, pause for more than 1.5 s, then tap once: no menu. The pause started the count again.
7. Tap the corner square three times, then once outside it: no menu. A tap anywhere else starts the count again too.
8. Tap the corner square four times, quickly. Studio saves, blanks the strip and closes. The system menu opens. Leave the system menu and Studio starts again, as it was saved: Plasma is still on the left.
9. Tap CONSOLES. Studio saves, blanks the strip and closes, and the console list opens. The next console starts on a cleared strip.

### 15b Automatic saving and power cuts
There is no save button. Studio writes each change to the memory card by itself, half a second after your finger lifts. A power cut leaves the old file or the new one, never half of one.

1. Tap STOP.
2. Drag BRIGHTNESS to the middle.
3. Tap +5s.
4. Tap the Fire block.
5. Tap Plasma.
6. Tap SEGMENTS.
7. Tap the Right lane.

With Three zones loaded, the show is now stopped, dimmer, 45 s long, with Plasma on the left: all of it is saved already. Stopped means the playhead; the effects still move.

The power is cut, with no warning. When Studio starts again, these are kept: the show, and that it was stopped; the brightness and the 45 s length; Plasma on the first block. Not kept: the playhead, which starts at 0:00; the page and the selection, which open on SHOW.

8. Tap ON. The power is cut while the strip is off. When Studio starts again, OFF is kept: the strip stays dark.
9. Tap OFF: back at the level from before the cut.
10. Slide BRIGHTNESS right and keep the finger down: a higher level, not saved yet, with the finger still down. The power is cut before the finger lifts. After the cut the level is the one from before the slide: a change made with the finger down can be lost.
11. Tap SHOWS: all four shows are back, in the same order.

Leaving with CONSOLES or the corner code saves on the way out (video 15a).

### 15c Limits: show length and lanes
When Studio refuses something, a short message near the bottom of the screen says why, for 3 s. Show length, with -5s and +5s at the top right of the SHOW page, runs from 5 s to 10 minutes in 5 s steps.

1. Tap +5s: 45 s now, but the blocks still end at 40 s.
2. Tap the ruler at 40 s: from 40 to 45 s no lane has a block, so the strip goes dark until the show loops.
3. Tap -5s: 40 s again.
4. Tap -5s again: refused, with the message `a block ends after that`. A show cannot end before its last block.
5. Lanes are stretches of the strip, one to six per show. Tap SEGMENTS.
6. Tap ADD. No LEDs are free, so ADD splits the selected lane: Lane 4 takes the second half of Left (LEDs 50–100), and the message reads `no free LEDs: Left gave its second half`. Lane 4 has no blocks yet, so that half of the strip goes dark.
7. Tap ADD twice more: six lanes, with Lane 5 and Lane 6 each cut from the one before (75–100, then 87–100).
8. Tap ADD once more: refused, with `six lanes is the desk's limit`.
9. Tap DEL: it turns red and asks, `tap DEL again to delete Lane 6`. A second tap within 3 s deletes the lane.
10. Tap DEL again: `lane and 0 blocks deleted`. Lane 6 is gone, and five lanes are left.
11. Tap SHOWS.
12. Tap NEW.
13. Tap SHOW: a new show, with one lane, no blocks, 40 s long.
14. Tap -5s seven times: 5 s, the shortest show.
15. Tap -5s again: still 5 s, and no message. At the other end the button does nothing in the same way (video 4b).
16. Tap SEGMENTS.
17. Tap DEL: refused, with `the desk keeps one lane`.

### 15d Limits: blocks and shows
A show holds at most 64 blocks, each at least 1 s long. This show is full: three lanes of short blocks.

1. Tap empty track: refused, with `sixty-four blocks is the show's limit`.
2. Tap the first short block.
3. Tap DUP: refused too, with the same message.
4. In the editor, tap DELETE twice (the first tap asks `tap DELETE again to delete the block`): 63 blocks, with room for one more.
5. Tap the half-second gap between two blocks: refused, with `no room for a block there`. A new block needs a gap of at least 1 s.
6. Tap the long empty stretch after the blocks: a new block, up to 10 s long, starts at the half second at or before the tap. There are 64 blocks again.
7. Tap DONE.
8. With 24 shows in the library, tap SHOWS, then NEW: refused, with `twenty-four shows is the desk's limit`.

This card shows the 64 blocks. More on shows: video 13e. Names of shows and lanes stop at 24 characters: video 13c.

## Reference

**Ways out**

| Control | Where | How | What happens | Exit code |
|---|---|---|---|---|
| CONSOLES | top right | press and release on it | Save, blank the strip, close; the console list (picker) opens | 42 |
| Corner code | top-left 220 px square | 4 taps, at most 1.5 s apart, within 5 s | Save, blank the strip, close; the system menu opens | 43 |

**What is saved** (state folder: `settings.json`, `state.json`, `shows/<id>.json`)

| Remembered after a restart or power cut | Not remembered |
|---|---|
| Every show (lanes, blocks, length, names) | Where the playhead was (starts at 0:00) |
| Which show is loaded | The page (starts on SHOW) |
| Playing or stopped | The selected block and the selected lane |
| Master brightness and the ON/OFF switch, including the level that ON will bring back while OFF | The picked card on SHOWS |
| The last effect chosen (for new blocks) | The editor's tab and colour slot |
| The eight recent colours and the kelvin slider | A DELETE or DEL that was waiting for its second tap |
| LED SETUP (count, supply, colour order) | |
| The order of the cards on SHOWS | |

Sources: kept: `host.py`, `state_blob`; `ui.py`, `_save` and `_load`. Not kept: `ui.py`, `StudioUI.__init__`; `library.py`, `Library.__init__`. Card order: `storage.py`, `_card_order` and `load_shows` (kept).

**Limits**

| What | Limit | Refusal message | Source |
|---|---|---|---|
| Shows in the library | 1 to 24 | "twenty-four shows is the desk's limit" / "the desk keeps one show" | `show.py`, `MAX_SHOWS`; `ui.py`, `_room_for_a_show` and `delete_show` |
| Lanes in a show | 1 to 6 | "six lanes is the desk's limit" / "the desk keeps one lane" | `show.py`, `MAX_LANES`; `ui.py`, `_apply` (`add`, `del`) |
| Blocks in a show | 0 to 64 | "sixty-four blocks is the show's limit" | `show.py`, `MAX_BLOCKS`; `timeline.py`, `release`; `ui.py`, `_apply` (`ed_dup`) |
| Show length | 5 to 600 s, steps of 5 s; new show 40 s | "a block ends after that" (shorter than the last block) | `show.py`, `MIN_LEN`, `MAX_LEN`, `LEN_STEP`, `DEFAULT_LEN`, `set_length`; `ui.py`, `_apply` (`len-`) |
| Block length | at least 1 s, in half seconds | "no room for a block there" (gap under 1 s) | `show.py`, `MIN_DUR`, `SNAP`; `timeline.py`, `release` |
| Block fade | 0 to 5 s | none | `show.py`, `MAX_FADE` |
| Show and lane names | 24 characters | no message; the field shows FULL and the name prompt `24 CHARACTERS IS THE LIMIT` in amber | `prompt.py`, `MAX_LEN`, `draw`; `multi/osk.py`, `Keyboard.handle` |

**Every toast** (shown 3 s, near the bottom of the screen)

| Message | When | Source |
|---|---|---|
| a block ends after that | -5s would cut off a block | `ui.py`, `_apply` (`len-`) |
| no room for a block there | Tap on a gap shorter than 1 s | `timeline.py`, `release` |
| sixty-four blocks is the show's limit | Tap on empty track with 64 blocks; DUP at 64 blocks | `timeline.py`, `release`; `ui.py`, `_apply` (`ed_dup`) |
| no room on this lane for a copy | DUP with no gap of 1 s on the lane | `ui.py`, `_apply` (`ed_dup`); `show.py`, `duplicate_block` |
| tap DELETE again to delete the block | First tap of DELETE in the block editor | `ui.py`, `_apply` (`ed_del`) |
| six lanes is the desk's limit | ADD with 6 lanes | `ui.py`, `_apply` (`add`) |
| no free LEDs: `<lane>` gave its second half | ADD with no free LEDs, when it splits the selected lane | `ui.py`, `_apply` (`add`) |
| no free LEDs to split | ADD with no free LEDs and a selected lane too short to split (a one-LED lane, with fewer than six lanes) | `ui.py`, `_apply` (`add`) |
| the desk keeps one lane | DEL on the only lane | `ui.py`, `_apply` (`del`) |
| tap DEL again to delete `<lane>` | First tap of DEL on SEGMENTS | `ui.py`, `_apply` (`del`) |
| lane and N blocks deleted | Second tap of DEL (`lane and 1 block deleted` for one) | `ui.py`, `_apply` (`del`) |
| twenty-four shows is the desk's limit | NEW or DUPLICATE with 24 shows | `ui.py`, `_room_for_a_show` |
| the desk keeps one show | DELETE with one show | `ui.py`, `delete_show` |
| tap DELETE again to delete `<show>` | First tap of DELETE on SHOWS | `ui.py`, `delete_show` and `_confirm` |
| could not delete the show | The show's file could not be removed (the show is kept) | `host.py`, `remove_show`; `storage.py`, `delete_show` |
| screen too small for the keyboard | The name keyboard does not fit the screen (not on the 1920 x 720 kiosk) | `host.py`, `_open_text_modal` |

## Good to know
- **CONSOLES fires on release**, only when the same finger pressed and released inside it; it turns a lighter blue-grey while pressed (`multi/switch_button.py`, `press`, `release`, `PRESSED`; `main.py`, `App._switch_event`, exit code 42).
- **The corner code** is counted on every press before Studio sees it; the press that completes it goes no further, and a press outside the square breaks the count (`multi/corner_code.py`, `CornerCode.tap`: `CORNER_PX` 220, `TAPS` 4, `GAP_S` 1.5, `TOTAL_S` 5.0; `main.py`, `App.handle_event`, exit code 43). The 5 s limit for all four taps can never bind, because three gaps of at most 1.5 s make 4.5 s. Studio keeps every control out of that square (`ui.py`, `_layout`).
- **Every exit saves first**: CONSOLES, the corner code, Escape, a stop signal and even a crash save the desk and the edited shows, then blank the strip (`main.py`, `run` and `App.shutdown`; `host.py`, `Host.shutdown`). The launcher also clears the strip between programs (`multi_console/launcher.py`, `clear_strip`).
- **When saving happens** (`main.py`, `App.run`, which calls `host.py`, `maybe_persist`): when something changed and no finger has touched the glass for 0.5 s (`PERSIST_QUIET_S`); after 5 s at most even with a finger down (`PERSIST_DEADLINE_S`); and an idle sweep every 30 s (`PERSIST_SWEEP_S`). A failed write is retried 5 s later.
- **Power-cut safe**: each file is written to a temporary file beside it, flushed to the card, renamed over the old one, and the folder flushed (`storage.py` and `multi/store.py`, `atomic_write_json`). A cut leaves the old or the new file, never a torn one. A deleted show's file is removed the same durable way, so it cannot come back (`host.py`, `remove_show`; `multi/store.py`, `remove_durably`).
- **What a cut can lose**: only changes made in the last half second before it (or, with a finger held down, the last five seconds; `host.py`, `PERSIST_QUIET_S` and `PERSIST_DEADLINE_S`). A level changed with the finger still on the brightness bar is one of these (see [Studio 3](03-power-brightness.md)).
- **The playhead is not saved** (`host.py`, `state_blob` keeps the `studio` blob: loaded show, playing, last effect, recent colours, kelvin; plus brightness and the power switch). A restarted show starts from 0:00. Studio always starts on the SHOW page with nothing selected (`ui.py`, `StudioUI.__init__`).
- **Card order survives a restart** (`storage.py`, `_card_order` and `load_shows`). The ready-made shows come first, in factory order (Warm lamp, Three zones, Ocean drift, Ember to twinkle), then your shows by number, then any other file by name. So "the first card", which DELETE loads when you delete the loaded show, is Warm lamp whenever it exists.
- **More than 24 show files on the card**: only the first 24 in card order load (ready-made shows, then `show-N` by N, then others by name) (`storage.py`, `load_shows`). The rest stay on the card and appear after a delete and a restart.
- **A longer show is dark at its end** until you add blocks there: a lane with no block under the playhead paints nothing (`engine.py`: a lane with no block paints nothing; `show.py`, `set_length`).
- **ADD with no free LEDs** splits the selected lane in two and gives the new lane the second half (`show.py`, `add_lane`). The new lane has no blocks, so those LEDs go dark until you add some.
- **DUP at 64 blocks** says "sixty-four blocks is the show's limit" (`ui.py`, `_apply`, action `ed_dup`).
- **A new block** runs 10 s, or to the next block or the end of the show if that comes sooner, starting at the half second at or before the tap (`show.py`, `add_block`, `NEW_DUR`, `MIN_DUR`, `snap_down`).
- **Two-tap confirms** (DELETE on SHOWS, DELETE in the editor, DEL on SEGMENTS) wait 3 s for the second tap (`ui.py`, `CONFIRM_S`). The button is red while waiting.

# Light Playground 7: Save / Load

| Part | Video | Length |
|---|---|---|
| 7a Saving a drawing | [07a-save.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-07a-save.mp4) · [captions](../../videos/playground/07a-save.srt) · [script](../../videos/playground/07a-save.md) | 1:18 |
| 7b Loading and replacing | [07b-load-replace.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-07b-load-replace.mp4) · [captions](../../videos/playground/07b-load-replace.srt) · [script](../../videos/playground/07b-load-replace.md) | 1:28 |
| 7c Many drawings, and what a load brings back | [07c-pages-and-what-loads.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-07c-pages-and-what-loads.mp4) · [captions](../../videos/playground/07c-pages-and-what-loads.srt) · [script](../../videos/playground/07c-pages-and-what-loads.md) | 1:12 |

Save / Load keeps drawings to bring back later: a child's picture, or a favourite effect. A saved drawing holds the colours, the effect, the shape and the brightness.

## Steps

### 7a: Saving a drawing
1. Tap Grown-ups.
2. Tap Save / Load. Nothing saved yet.
3. Tap Save new. A name is offered: My drawing.
4. Type S, U, N. The first letter replaces the whole offered name.
5. Tap Save. "Saved: SUN", and a card with a small picture of the strip.
6. Tap Save new.
7. Tap Backspace. The name box is empty.
8. Tap Save. Refused: "Give your drawing a name first."
9. Type A, Space, B. Space puts a gap between words. The keyboard has capitals and Space only.
10. Keep typing, past 32. The 33rd is not added: 32 characters at most.
11. Tap Cancel. Cancel saves nothing: SUN is the only card.

Recap: Save new, type a name, Save.

### 7b: Loading and replacing
1. Tap Grown-ups.
2. Tap Save / Load. Two saved drawings, SEA and SUN, each with a picture.
3. Tap Load selected. Nothing is chosen: "Choose a saved drawing first."
4. Tap the SUN card. White frame: SUN is selected.
5. Tap Load selected. The strip swaps to SUN: yellow, then pink. The green stroke is gone, so save first to keep what is there. Save SUN's colours over SEA.
6. Tap Save new.
7. Type S, E, A.
8. Tap Save. That name is taken: replace it, or pick another.
9. Tap Change name. Back to the keyboard, with SEA kept, to change it.
10. Tap Save again.
11. Tap Back. Back saves nothing: SEA is still blue and green.
12. Tap Save new.
13. Type S, E, A.
14. Tap Save.
15. Tap Replace saved scene. SEA's picture is now yellow and pink. The old SEA is gone. There is no delete button: saved drawings stay.

Recap: pick a card, Load selected; save under its name to replace it.

### 7c: Many drawings, and what a load brings back
In the video, the example has seven saved drawings: ANT, BEE, CAT, DOG, EMU and FOX, each on the straight line at 59 %; and OWL, blue and yellow, made on a circle at 100 %.

1. Tap Grown-ups.
2. Tap Brightness. The level is 59 % before the load.
3. Tap Back.
4. Tap Save / Load. Six cards to a page, in A-to-Z order.
5. Tap Next. Page two: the seventh drawing, OWL.
6. Tap Previous. Back to page one.
7. Tap Next.
8. Tap the OWL card.
9. Tap Load selected. "Loaded: OWL". The strip shows its blue and yellow.
10. Tap Back.
11. Tap Brightness. It reads 100 % after the load: OWL brought back its brightness.
12. Tap Back.
13. Tap Done. And its shape: the light tube is a circle.

Recap: Previous and Next for more cards; a load brings it all back.

## Reference

| Control | Page | What it does |
|---|---|---|
| Card | Saved drawings | Selects a drawing ("Selected: NAME"). Six per page, in A-to-Z order, each with a 160 x 64 picture. |
| Previous / Next | Saved drawings | Pages of six. |
| Save new | Saved drawings | Opens the naming page. |
| Load selected | Saved drawings | Loads the selected drawing. |
| On-screen keys | Naming page | The 26 capitals in QWERTY rows, and Space. Backspace removes a letter (or the whole offered name). 32 characters at most. |
| Save | Naming page | Saves; refused when the name is empty; asks when the name is taken. |
| Replace saved scene / Change name | The question | Overwrite the old drawing, or go back to the keyboard. |
| Back / Cancel | Each page | Saved drawings: back to the menu. Naming page and the question: back to Saved drawings. |

## Good to know
- What is saved (`src/ui/app.py` `App._save_scene`): the effect and its settings (with the painted colours when it is a drawing), the shape, brightness, hue, speed, tempo and a thumbnail of the strip at that moment. Files are `scenes/NAME.json` in Playground's state folder, written atomically, where NAME is the sanitised name (`state.scene_path`).
- File names are sanitised: other characters become `_`, and the name is cut to 64 characters (`src/state.py` `_sanitize`).
- Names are at most 32 characters, and spaces count. The 33rd key adds nothing (`PlaygroundTools.action`, `len(self.name) < 32`).
- Names cannot contain digits on the on-screen keyboard. A hardware keyboard types any printable character (`PlaygroundTools.handle_event`, KEYDOWN branch).
- Loading replaces all of that (`App._on_load_scene`): the drawing, the shape and the brightness. A drawing brings back its own shape and its own brightness (`App._animate_brightness`). The brightness is applied only while the light is on. Loading while the light is off keeps it off. With the light on, a level of 0 in a loaded drawing is replaced by the remembered level (`PlaygroundUI._keep_level`, called from `adopt_active` and `tick`).
- Saving and loading wait until every finger is off the glass, and show "Saving…" / "Loading…" for one frame first (`PlaygroundTools._queue`, `pending_frames = 1`).
- There is no delete.

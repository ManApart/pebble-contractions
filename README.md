```
pebble clean
pebble wipe
pebble install --phone 192.168....
pebble emu-battery --percent 80
pebble emu-bt-connection --connected no
pebble emu-set-timeline-quick-view on
pebble emu-time-format --emulator emery --format 12h
BROWSER=firefox pebble emu-app-config
```


## [App Page](https://apps.repebble.com/3d5c7fa61c104f67a66b0708)

Inspired by the older [Contractions App](https://apps.repebble.com/contractions_531d9a3714708baa95000189) I wanted something that specifically would give me a countdown to the expected next contraction. Note that this explicitly targets Pebble Time 2. It should work on the Round 2, but has not been tested there and may have reduced functionality.

Two definitions:
- Apart: How people normally measure contractions. The time between the start of contraction A and the start of contraction B. (Includes A's duration)
- Gap: My definition, used for estimating the next contraction. The time between the END of contraction A and the start of contraction B.

Home Screen
- Visible clock while timing a contraction
- Display last contraction end time and duration (Lasted)
- When not contracting, shows countdown estimate till next contraction
  - Uses the last several contractions within an hour of current time
- Up goes to history, down goes to manually add, select starts/ends a contraction

History Screen
- List contractions (tested with up to 100)
- Delete individual contractions
- Delete full history

Add Screen
- Manually add a contraction with a start and duration

Settings
- Export history in csv and table to send to your provider
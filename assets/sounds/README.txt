LOCKED WARD — Audio Architecture Notes

LOCKED WARD ships with a zero-dependency Web Audio API procedural horror sound synthesizer built directly into script.js (AudioSystem), providing:
- Ambient hospital sub-bass drone and distant medical pulse
- Electrical hum, crackle, and power surge sweeps
- Pneumatic sliding door unlocks and locked door thuds
- Interactive switch clicks, item pickups, puzzle feedback chimes/buzzers
- Laser/spark hazard warnings and damage feedback
- Level completion and final escape victory fanfares

Optional External Audio Support:
If custom .mp3/.wav/.ogg files are placed in this directory and registered via `AudioSystem.registerExternalTrack(cueName, 'assets/sounds/filename.mp3')`, the audio system will automatically play them while keeping procedural synthesis as a resilient fallback.

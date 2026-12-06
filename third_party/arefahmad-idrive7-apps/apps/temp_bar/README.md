# Temp Bar

Engine oil, coolant, gearbox and cabin temperatures on the instrument cluster, in the blank space of the bottom
strip (between the clock and the drive mode), or as an island at the top.

Version 1.0.0 · iDrive 7 · package `temp_bar` · needs the **Cluster renderer** tool from the Store

## What it shows

Each value can be turned on or off in Settings, and put in any order (Settings > Order). The bar is as wide as its
values: with few it stays small and centred; with many the type gets smaller, and the last ones are left out when
they would not fit. A value the car is not sending right now is hidden and the others close up.

| Value | On by default | Source |
| --- | --- | --- |
| Engine oil | yes | the car's engine temperature signal |
| Coolant | yes | the same signal |
| Gearbox oil | yes | the car's basic data set |
| Cabin | yes | the climate control |
| Intake air | no | the engine control unit (read-only request) |
| High-voltage battery | no | the hybrid system's battery temperature signal |
| Outside | no | the car's outside temperature |
| Fuel flow (live) | no | the engine control unit (read-only request); it follows the pedal with about a second of delay |

Colours as in Redline: cold blue below 60 °C (gearbox 50 °C), hot red above 112 °C coolant, 120 °C gearbox, 130 °C
oil; oil is yellow while it warms up (below 75 °C). The cabin value turns blue while the cabin cools and orange
while it heats. The cold blue can be changed (Settings > Cold colour). Units: °C or °F (fuel flow L/h or gal/h).

The look (black, smoked glass, outline, plain text), the font (Inter or Barlow), the one-row or stacked layout and
the island preset are as in ETA Bar. Move it with Up, Down, Left, Right, Bigger and Smaller; Reset puts it back.
It steps aside for BMW's pop-ups, Check Control messages and other apps' cluster themes. The app is in English and
Russian, following the head unit's language.

Nothing is written to the car: signals and read-only requests only.

## Credits

Temp Bar is built on **ETA Bar** by aref ([arefahmad/idrive7-apps](https://github.com/arefahmad/idrive7-apps), MIT):
the strip, its placement, the island and the stepping aside are his; the values, colours, order and Russian text are
new. See `LICENSE`.

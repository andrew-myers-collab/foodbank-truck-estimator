# foodbank-truck-estimator

[![ci](https://github.com/andrew-myers-collab/foodbank-truck-estimator/actions/workflows/ci.yml/badge.svg)](https://github.com/andrew-myers-collab/foodbank-truck-estimator/actions/workflows/ci.yml)

A food drive organizer must book a truck and bring pallets before the drive starts. A wrong guess costs a second trip or an empty truck. This page turns the expected donations (cases by food type, with case size and weight) into a count of pallets and trucks, in plain words. It is one HTML page with small tested modules. It has no framework, no build step, no server, and makes no network request.

## Quick start

Open the page (Windows: `start index.html`). Type the cases for each food, pick a truck, and read the plan. Use "Print the plan" for a one-page copy.

Run the tests and the demo (Node 20 or 22):

```
node --test
node demo.js
```

`node demo.js [file.csv]` exits with 0 on success and 2 when the input file cannot be read.

## Sample output

```
Demo Neighborhood Drive: 1,150 cases
Pallets: 21 (cube bound 19)
16 ft box truck: 5 trucks. 26 ft box truck: 3 trucks.
Warning: Bottled water: weight limits this pallet, not space. [PLN002]
Warning: Tall Crate: one case is taller than the stack limit. It is not counted. [PLN001]
Skipped: Line 8 (Mystery box) is skipped: cases must be a number greater than 0. [LIN001]
```

The demo uses a pallet with a 1500 kg weight limit. The water line has heavy cases (24 kg each), so weight limits the pallet before space does.

## How the estimate works

1. Each case type is placed on the pallet floor. The code tries both turns of the case and keeps the better count per layer.
2. The number of layers is the stack height limit divided by the case height, rounded down. Cases per pallet is layers times cases per layer, capped by the pallet weight limit (empty pallet weight included).
3. If one case does not fit (too tall, too large, or too heavy), the cases are listed as "does not fit", not counted, and a warning (PLN001) is shown. If weight sets the limit, the page says so (PLN002).
4. Whole pallets come first. The cases left over are split into layers.
5. Leftover layers go on mixed pallets, heaviest layer first, first fit. A mixed pallet stops at the height and weight limit.
6. A quick volume check gives a lower bound: total case volume divided by 85 percent of the pallet volume. If the layer result is more than 25 percent above this bound, the page warns (PLN003).
7. Pallets go on the truck floor, heaviest first. No pallet is stacked on another. A truck is full at its floor spaces or its weight limit. The number of trips is the number of loads one vehicle must carry.

Percent values in the plain text are rounded up. A line with a negative, zero, or non-number value is skipped and listed (LIN001).

## Truck presets and how to change them

Presets live in `trucks.js` (outside floor length x width in cm, payload in kg): cargo van, 16 ft box truck, 26 ft box truck, 53 ft trailer. These are typical values. Check your truck. On the page, pick "custom" or edit any truck field. To add a preset, add one object to the array in `trucks.js`. Food presets are in `foods.js`.

Pallet default: 120 x 100 cm, 150 cm stack height, 1000 kg limit, 20 kg empty weight. These are common sizes. Check your own pallets.

CSV columns: `food,cases,length_cm,width_cm,height_cm,weight_kg`. The header is optional. CSV always uses cm and kg.

## Design notes

- Pure modules: `units.js`, `stacking.js`, `plan.js`, `truck.js`, `csv.js`, `session.js`. Each loads in Node with `require` and in the browser as a global. Only `index.html` and `view.js` touch the DOM.
- The truck code follows the design of the sibling `pallet-wave-estimator` project (best-of-two-turns floor count, heaviest-first placement), simplified to one level and one item per layer.
- All math is metric. The unit switch only converts what the page shows, and rounds to 3 decimals.
- The page saves its state in `localStorage` inside try/catch. If storage fails, the page still works.

## Limits

- This is a planning estimate. Check the real truck and pallet sizes. It is not exact.
- No route planning, cost, or maps. Mixed pallets use simple first fit, not a full optimizer.
- A pallet is not stacked on another pallet. Cases are not checked for crush strength.
- Truck sizes are rounded typical values, not legal axle or road limits.
- The page layout was checked with a headless browser load and a static CSS rule (no fixed width above 100 percent). It was not tested on a real phone.

All data is synthetic.

## License

MIT. See `LICENSE`.

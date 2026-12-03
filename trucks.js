// Truck presets. Outside floor length x width (cm) and payload (kg).
// typical, check your truck
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Trucks = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return [
    { name: 'cargo van', lengthCm: 300, widthCm: 130, payloadKg: 700 },
    { name: '16 ft box truck', lengthCm: 480, widthCm: 230, payloadKg: 2500 },
    { name: '26 ft box truck', lengthCm: 780, widthCm: 240, payloadKg: 4500 },
    { name: '53 ft trailer', lengthCm: 1600, widthCm: 250, payloadKg: 20000 },
  ];
});

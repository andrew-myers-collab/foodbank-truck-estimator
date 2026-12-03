// Food presets. Synthetic, editable. Size in cm, weight in kg per case.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Foods = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return [
    { food: 'Canned vegetables (case of 24 cans)', lengthCm: 35, widthCm: 25, heightCm: 12, weightKg: 10 },
    { food: 'Bottled water (case of 24 bottles)', lengthCm: 40, widthCm: 28, heightCm: 20, weightKg: 12 },
    { food: 'Dry pasta (case of 12 bags)', lengthCm: 40, widthCm: 30, heightCm: 25, weightKg: 8 },
    { food: 'Cereal (case)', lengthCm: 36, widthCm: 28, heightCm: 32, weightKg: 5 },
    { food: 'Produce crate', lengthCm: 60, widthCm: 40, heightCm: 25, weightKg: 15 },
  ];
});

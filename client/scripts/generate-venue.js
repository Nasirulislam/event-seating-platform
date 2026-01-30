const fs = require('fs');
const path = require('path');

const statuses = ['available', 'reserved', 'sold', 'held'];
const priceTiers = [1, 2, 3];

const sections = [];
let totalSeats = 0;

for (let s = 1; s <= 10; s++) {
  const rows = [];
  for (let r = 1; r <= 25; r++) {
    const seats = [];
    for (let c = 1; c <= 60; c++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const priceTier = priceTiers[Math.floor(Math.random() * priceTiers.length)];
      seats.push({
        id: `seat-${s}-${r}-${c}`,
        col: c,
        x: 50 + (s - 1) * 100 + c * 20,
        y: 800 - (r - 1) * 20,
        priceTier,
        status
      });
      totalSeats++;
    }
    rows.push({
      id: `row-${s}-${r}`,
      seats
    });
  }
  sections.push({
    id: `section-${s}`,
    name: `Section ${s}`,
    transform: {
      x: 100 + (s - 1) * 200,
      y: 800,
      scale: 1.0
    },
    rows
  });
}

const venue = {
  id: 'venue-1',
  name: 'Grand Concert Hall',
  dimensions: {
    width: 2000,
    height: 1500
  },
  sections
};

const outputPath = path.join(__dirname, '..', 'public', 'venue.json');
fs.writeFileSync(outputPath, JSON.stringify(venue, null, 2));
console.log(`Generated venue.json with ${totalSeats} seats`);

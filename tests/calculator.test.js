import assert from "node:assert/strict";
import test from "node:test";
import {
  computeCloudEmissions,
  computeFlightEmissions,
  computeLogisticsEmissions,
  quoteUnCerOffset,
} from "../src/calculator.js";

test("logistics emissions match GHG Protocol factors", () => {
  const road = computeLogisticsEmissions(1000, 1000, "road");
  assert.equal(road.emissions_tonnes, 0.105);
  assert.equal(road.emissions_kg, 105);
  const air = computeLogisticsEmissions(1000, 1000, "air");
  assert.equal(air.emissions_tonnes, 1);
  const ocean = computeLogisticsEmissions(1000, 1000, "ocean");
  assert.equal(ocean.emissions_tonnes, 0.01);
});

test("flight emissions apply haul bands and cabin multipliers", () => {
  const shortEco = computeFlightEmissions(1, 400, "economy");
  assert.equal(shortEco.haul_classification, "short_haul");
  assert.equal(shortEco.emissions_kg, 100);
  const longBiz = computeFlightEmissions(2, 5000, "business");
  assert.equal(longBiz.haul_classification, "long_haul");
  assert.equal(longBiz.emissions_kg, 2750);
});

test("cloud emissions differentiate hyperscaler intensity", () => {
  const gcp = computeCloudEmissions(10000, "gcp");
  const aws = computeCloudEmissions(10000, "aws");
  assert.equal(gcp.emissions_kg, 1);
  assert.equal(aws.emissions_kg, 2.5);
});

test("UN CER quote enforces $6/tonne and $1 minimum", () => {
  assert.equal(quoteUnCerOffset(0.05).total_cost_usd, 1);
  assert.equal(quoteUnCerOffset(10, "methane_capture").total_cost_usd, 60);
});

test("invalid inputs fail loudly", () => {
  assert.throws(() => computeLogisticsEmissions(-5, 100, "road"));
  assert.throws(() => computeLogisticsEmissions(100, 100, "teleport"));
  assert.throws(() => computeFlightEmissions(0, 500, "economy"));
  assert.throws(() => computeCloudEmissions(NaN, "gcp"));
  assert.throws(() => quoteUnCerOffset(0));
});

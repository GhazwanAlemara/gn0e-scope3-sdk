/**
 * Pure deterministic GHG Protocol Scope 3 & UN CER offset calculation engine.
 * Zero runtime dependencies. Matches gn0e.com production emission factors.
 */

const VALID_FREIGHT_METHODS = new Set(["road", "air", "ocean"]);
const VALID_CABIN_CLASSES = new Set(["economy", "business", "first"]);
const CLOUD_FACTORS = {
  aws: 0.00025,
  gcp: 0.00010,
  azure: 0.00020,
  average: 0.00025,
};
const VALID_PROJECT_TYPES = new Set([
  "reforestation",
  "renewable_wind",
  "renewable_solar",
  "methane_capture",
  "clean_water",
]);

function assertPositiveFinite(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`Invalid '${fieldName}': must be a finite number greater than 0.`);
  }
  return num;
}

export function computeLogisticsEmissions(weight_kg, distance_km, method = "road") {
  const w = assertPositiveFinite(weight_kg, "weight_kg");
  const d = assertPositiveFinite(distance_km, "distance_km");
  const transportMethod = String(method || "road").toLowerCase();
  if (!VALID_FREIGHT_METHODS.has(transportMethod)) {
    throw new Error(`Invalid 'method': expected road, air, or ocean (got '${method}').`);
  }
  const factor = transportMethod === "air" ? 0.001 : transportMethod === "ocean" ? 0.00001 : 0.000105;
  const tonnesCO2e = (w / 1000) * d * factor;
  const emissions_kg = tonnesCO2e * 1000;
  const unBenchmarkPriceUsd = Math.max(1.0, tonnesCO2e * 6.0);

  return {
    category: "logistics_freight",
    method: transportMethod,
    weight_kg: w,
    distance_km: d,
    emissions_kg: parseFloat(emissions_kg.toFixed(4)),
    emissions_tonnes: parseFloat(tonnesCO2e.toFixed(6)),
    emissions_factor_t_per_tkm: factor,
    estimated_offset_cost_usd: parseFloat(unBenchmarkPriceUsd.toFixed(2)),
    standard: "GHG Protocol Corporate Value Chain (Scope 3) Standard",
  };
}

export function computeFlightEmissions(passengers, distance_km, cabin_class = "economy") {
  const numPax = assertPositiveFinite(passengers, "passengers");
  const dist = assertPositiveFinite(distance_km, "distance_km");
  const cls = String(cabin_class || "economy").toLowerCase();
  if (!VALID_CABIN_CLASSES.has(cls)) {
    throw new Error(`Invalid 'cabin_class': expected economy, business, or first (got '${cabin_class}').`);
  }
  let baseFactor = 0.15;
  let haulType = "medium_haul";
  if (dist < 500) {
    baseFactor = 0.25;
    haulType = "short_haul";
  } else if (dist > 3700) {
    baseFactor = 0.11;
    haulType = "long_haul";
  }
  const multiplier = cls === "business" ? 2.5 : cls === "first" ? 4.0 : 1.0;
  const kgCO2e = numPax * dist * baseFactor * multiplier;
  const tonnesCO2e = kgCO2e / 1000;
  const unBenchmarkPriceUsd = Math.max(1.0, tonnesCO2e * 6.0);

  return {
    category: "business_travel_flights",
    passengers: numPax,
    distance_km: dist,
    cabin_class: cls,
    haul_classification: haulType,
    cabin_multiplier: multiplier,
    emissions_kg: parseFloat(kgCO2e.toFixed(2)),
    emissions_tonnes: parseFloat(tonnesCO2e.toFixed(6)),
    estimated_offset_cost_usd: parseFloat(unBenchmarkPriceUsd.toFixed(2)),
    standard: "ICAO Carbon Emissions Methodology",
  };
}

export function computeCloudEmissions(server_hours, provider = "average") {
  const hours = assertPositiveFinite(server_hours, "server_hours");
  const prov = String(provider || "average").toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(CLOUD_FACTORS, prov)) {
    throw new Error(`Invalid 'provider': expected aws, gcp, azure, or average (got '${provider}').`);
  }
  const factor = CLOUD_FACTORS[prov];
  const kgCO2e = hours * factor;
  const tonnesCO2e = kgCO2e / 1000;
  const unBenchmarkPriceUsd = Math.max(1.0, tonnesCO2e * 6.0);

  return {
    category: "cloud_compute_infrastructure",
    provider: prov,
    server_hours: hours,
    provider_carbon_intensity_kg_per_hour: factor,
    emissions_kg: parseFloat(kgCO2e.toFixed(4)),
    emissions_tonnes: parseFloat(tonnesCO2e.toFixed(6)),
    estimated_offset_cost_usd: parseFloat(unBenchmarkPriceUsd.toFixed(2)),
    standard: "Cloud Carbon Footprint Open Standard",
  };
}

export function quoteUnCerOffset(tonnes_co2e, project_type = "reforestation") {
  const tonnes = assertPositiveFinite(tonnes_co2e, "tonnes_co2e");
  const pType = String(project_type || "reforestation").toLowerCase();
  if (!VALID_PROJECT_TYPES.has(pType)) {
    throw new Error(`Invalid 'project_type': got '${project_type}'.`);
  }
  const unitPricePerTonne = 6.0;
  const totalCostUsd = Math.max(1.0, tonnes * unitPricePerTonne);

  return {
    quote_id: `gn0e_quote_${Date.now()}`,
    volume_tonnes_co2e: tonnes,
    project_type: pType,
    unit_price_usd_per_tonne: unitPricePerTonne,
    total_cost_usd: parseFloat(totalCostUsd.toFixed(2)),
    currency: "USD",
    registry_standards: [
      "UNFCCC Clean Development Mechanism (CDM)",
      "Paris Agreement Article 6",
      "Gold Standard Verified Emission Reductions",
    ],
    retirement_url: "https://gn0e.com",
    status: "ESTIMATE_ONLY_RETIRE_ON_GN0E",
  };
}

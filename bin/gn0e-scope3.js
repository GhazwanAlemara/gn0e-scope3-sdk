#!/usr/bin/env node
/**
 * gn0e-scope3 CLI & zero-dependency JSON-RPC 2.0 stdio MCP server.
 */

import readline from "node:readline";
import {
  computeCloudEmissions,
  computeFlightEmissions,
  computeLogisticsEmissions,
  quoteUnCerOffset,
} from "../src/calculator.js";

const MCP_TOOLS = [
  {
    name: "gn0e_calculate_scope3_logistics",
    description: "Calculate GHG Scope 3 freight emissions (road, air, ocean) and UN CER offset estimate.",
    inputSchema: {
      type: "object",
      properties: {
        weight_kg: { type: "number" },
        distance_km: { type: "number" },
        method: { type: "string", enum: ["road", "air", "ocean"] },
      },
      required: ["weight_kg", "distance_km", "method"],
    },
  },
  {
    name: "gn0e_calculate_flight_emissions",
    description: "Calculate ICAO passenger flight CO2e emissions factoring haul class and cabin multiplier.",
    inputSchema: {
      type: "object",
      properties: {
        passengers: { type: "number" },
        distance_km: { type: "number" },
        cabin_class: { type: "string", enum: ["economy", "business", "first"] },
      },
      required: ["passengers", "distance_km"],
    },
  },
  {
    name: "gn0e_calculate_cloud_emissions",
    description: "Calculate cloud compute infrastructure CO2e across AWS, GCP, Azure, or average.",
    inputSchema: {
      type: "object",
      properties: {
        server_hours: { type: "number" },
        provider: { type: "string", enum: ["aws", "gcp", "azure", "average"] },
      },
      required: ["server_hours"],
    },
  },
  {
    name: "gn0e_quote_un_cer_offset",
    description: "Generate a UN CER carbon offset estimate (electronic retirement certificates at gn0e.com).",
    inputSchema: {
      type: "object",
      properties: {
        tonnes_co2e: { type: "number" },
        project_type: { type: "string", enum: ["reforestation", "renewable_wind", "renewable_solar", "methane_capture", "clean_water"] },
      },
      required: ["tonnes_co2e"],
    },
  },
];

function handleRpc(msg) {
  const { id = null, method, params = {} } = msg || {};
  if (method === "notifications/initialized") return null;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "gn0e-scope3-sdk", version: "1.0.0" },
      },
    };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  if (method === "tools/call") {
    const args = params.arguments || {};
    try {
      let out;
      if (params.name === "gn0e_calculate_scope3_logistics") {
        out = computeLogisticsEmissions(args.weight_kg, args.distance_km, args.method);
      } else if (params.name === "gn0e_calculate_flight_emissions") {
        out = computeFlightEmissions(args.passengers, args.distance_km, args.cabin_class);
      } else if (params.name === "gn0e_calculate_cloud_emissions") {
        out = computeCloudEmissions(args.server_hours, args.provider);
      } else if (params.name === "gn0e_quote_un_cer_offset") {
        out = quoteUnCerOffset(args.tonnes_co2e, args.project_type);
      } else {
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${params.name}` } };
      }
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], isError: false },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ error: err.message }) }], isError: true },
      };
    }
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

function getFlag(args, name, fallback) {
  const idx = args.indexOf(name);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || "demo";

  if (cmd === "demo") {
    console.log(
      JSON.stringify(
        {
          logistics: computeLogisticsEmissions(12000, 850, "road"),
          flight: computeFlightEmissions(2, 6500, "business"),
          cloud: computeCloudEmissions(10000, "gcp"),
          quote: quoteUnCerOffset(5.5, "reforestation"),
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === "logistics") {
    console.log(JSON.stringify(computeLogisticsEmissions(getFlag(args, "--weight-kg"), getFlag(args, "--distance-km"), getFlag(args, "--method", "road")), null, 2));
    return;
  }
  if (cmd === "flight") {
    console.log(JSON.stringify(computeFlightEmissions(getFlag(args, "--passengers"), getFlag(args, "--distance-km"), getFlag(args, "--cabin", "economy")), null, 2));
    return;
  }
  if (cmd === "cloud") {
    console.log(JSON.stringify(computeCloudEmissions(getFlag(args, "--hours"), getFlag(args, "--provider", "average")), null, 2));
    return;
  }
  if (cmd === "quote") {
    console.log(JSON.stringify(quoteUnCerOffset(getFlag(args, "--tonnes"), getFlag(args, "--type", "reforestation")), null, 2));
    return;
  }
  if (cmd === "mcp-stdio") {
    const rl = readline.createInterface({ input: process.stdin, terminal: false });
    rl.on("line", (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const reply = handleRpc(JSON.parse(trimmed));
        if (reply) process.stdout.write(JSON.stringify(reply) + "\n");
      } catch (err) {
        process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n");
      }
    });
    return;
  }

  console.error(`Unknown command: ${cmd}. Use demo | logistics | flight | cloud | quote | mcp-stdio`);
  process.exit(1);
}

main();
